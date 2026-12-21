<?php

namespace App\Services\Donation;

use App\Models\Donation;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Tier donatur dari total donasi lunas (config/tiers.php). Dihitung dari tabel donations setiap kali
 * dibutuhkan, jadi pembayaran baru dan refund langsung berpengaruh tanpa perlu disinkronkan.
 */
class TierService
{
    /** @return Collection<int, array{key: string, level: int, name: string, min_amount: int}> */
    public function all(): Collection
    {
        return collect(config('tiers'))->map(fn (array $tier, int $index) => ['key' => $tier['key'], 'level' => $index + 1] + $tier);
    }

    /** @return array{key: string, level: int, name: string, min_amount: int} */
    public function forTotal(int $total): array
    {
        return $this->all()->last(fn (array $tier) => $total >= $tier['min_amount']);
    }

    /** @return array<string, mixed>  Tier dan kemajuan milik pengguna sendiri, termasuk bila disembunyikan dari publik */
    public function progressOf(User $user): array
    {
        $donations = $user->donations()->where('status', Donation::STATUS_PAID)
            ->orderBy('paid_at')->orderBy('id')->get(['amount', 'paid_at']);
        $total = (int) $donations->sum('amount');
        $tier = $this->forTotal($total);
        $next = $this->after($tier);

        return [
            'tier' => $tier,
            'next' => $next,
            'total_donated' => $total,
            'percent' => $next ? intdiv($total * 100, $next['min_amount']) : 100,
            'tiers' => $this->withReachedAt($donations, $user),
        ];
    }

    /**
     * Semua tier dengan `reached_at`: waktu bayar donasi yang membuat totalnya cukup, atau null bila belum.
     * Tier pertama dimiliki sejak akun dibuat.
     *
     * @param  Collection<int, Donation>  $donations  Donasi lunas, urut dari yang pertama dibayar
     * @return Collection<int, array<string, mixed>>
     */
    private function withReachedAt(Collection $donations, User $user): Collection
    {
        $sum = 0;
        $steps = $donations->map(function (Donation $donation) use (&$sum) {
            return ['total' => $sum += $donation->amount, 'paid_at' => $donation->paid_at];
        });

        return $this->all()->map(fn (array $tier) => $tier + [
            'reached_at' => $tier['min_amount'] === 0
                ? $user->created_at
                : $steps->firstWhere('total', '>=', $tier['min_amount'])['paid_at'] ?? null,
        ]);
    }

    /**
     * Tier yang boleh tampil di publik, per ID pengguna. Yang menyembunyikan tier tidak ada di hasilnya;
     * begitu juga yang menyembunyikan nama, karena tier bisa membantu menebak siapa orangnya.
     *
     * @param  Collection<int, int>  $userIds
     * @return Collection<int, array<string, mixed>>
     */
    public function publicFor(Collection $userIds): Collection
    {
        $visible = User::withTrashed()
            ->whereIn('id', $userIds->unique())
            ->where('hide_tier', false)
            ->where('hide_name', false)
            ->pluck('id');
        $totals = Donation::whereIn('user_id', $visible)
            ->where('status', Donation::STATUS_PAID)
            ->groupBy('user_id')
            ->selectRaw('user_id, SUM(amount) as total')
            ->pluck('total', 'user_id');

        return $visible->mapWithKeys(fn (int $id) => [$id => $this->forTotal((int) $totals->get($id, 0))]);
    }

    /** Tambahkan `total_donated` ke query pengguna, dan saring berdasarkan tier bila diisi. */
    public function applyTo(Builder $users, ?string $key): Builder
    {
        $users->withSum(['donations as total_donated' => fn ($query) => $query->where('status', Donation::STATUS_PAID)], 'amount');
        if ($key === null) {
            return $users;
        }

        $tier = $this->all()->firstWhere('key', $key);
        $next = $this->after($tier);
        $total = fn () => Donation::selectRaw('COALESCE(SUM(amount), 0)')
            ->whereColumn('donations.user_id', 'users.id')
            ->where('status', Donation::STATUS_PAID);

        return $users
            ->where($total(), '>=', $tier['min_amount'])
            ->when($next, fn ($query) => $query->where($total(), '<', $next['min_amount']));
    }

    /**
     * Kenaikan tier akibat satu donasi, dilihat dari urutan pembayarannya; null bila tidak naik.
     *
     * @return array{from: array<string, mixed>, to: array<string, mixed>}|null
     */
    public function changeFrom(Donation $donation): ?array
    {
        if ($donation->status !== Donation::STATUS_PAID) {
            return null;
        }

        $before = (int) Donation::where('user_id', $donation->user_id)
            ->where('status', Donation::STATUS_PAID)
            ->where(fn ($query) => $query
                ->where('paid_at', '<', $donation->paid_at)
                ->orWhere(fn ($same) => $same->where('paid_at', $donation->paid_at)->where('id', '<', $donation->id)))
            ->sum('amount');
        $from = $this->forTotal($before);
        $to = $this->forTotal($before + $donation->amount);

        return $to['level'] > $from['level'] ? ['from' => $from, 'to' => $to] : null;
    }

    /** Tier di atasnya; null bila sudah yang tertinggi. */
    private function after(array $tier): ?array
    {
        return $this->all()->firstWhere('level', $tier['level'] + 1);
    }
}
