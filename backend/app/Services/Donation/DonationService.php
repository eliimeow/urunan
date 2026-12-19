<?php

namespace App\Services\Donation;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\Donation;
use App\Models\User;
use App\Services\Midtrans\MidtransClient;
use App\Services\Support\CsvExporter;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class DonationService
{
    private const PER_PAGE = 15;
    private const PAYMENT_EXPIRY_HOURS = 24;

    public function __construct(
        private MidtransClient $midtrans,
        private PaymentStatusService $payments,
        private CsvExporter $csv,
    ) {
    }

    public function ensureCampaignAcceptsDonations(Campaign $campaign): void
    {
        if ($campaign->status !== Campaign::STATUS_ACTIVE) {
            throw new ApiException('Kampanye ini sedang tidak aktif menerima donasi.');
        }

        if ($campaign->deadline_at->isPast()) {
            throw new ApiException('Batas waktu kampanye telah berakhir.');
        }
    }

    /**
     * Catat donasi berstatus pending lalu buat transaksi Snap di Midtrans.
     *
     * @param  array<string, mixed>  $data  Data tervalidasi dari StoreDonationRequest
     */
    public function donate(Campaign $campaign, User $donor, array $data): Donation
    {
        $donation = Donation::create([
            'order_id' => $this->generateOrderId(),
            'campaign_id' => $campaign->id,
            'user_id' => $donor->id,
            'is_anonymous' => (bool) ($data['is_anonymous'] ?? false),
            'message' => $data['message'] ?? null,
            'amount' => $data['amount'],
            'status' => Donation::STATUS_PENDING,
            'expired_at' => now()->addHours(self::PAYMENT_EXPIRY_HOURS),
        ]);

        try {
            $snap = $this->midtrans->createSnapTransaction($this->snapPayload($donation, $campaign, $donor));
            $donation->update([
                'snap_token' => $snap['token'],
                'snap_redirect_url' => $snap['redirect_url'] ?? null,
            ]);
        } catch (Throwable $e) {
            $donation->update(['status' => Donation::STATUS_FAILED]);

            report($e);
            $message = $e instanceof ConnectionException
                ? 'Layanan pembayaran sedang tidak bisa dihubungi. Silakan coba lagi nanti.'
                : $e->getMessage();

            throw new ApiException($message, 502, ['order_id' => $donation->order_id]);
        }

        return $donation->fresh();
    }

    /** @param  string[]|null  $statuses */
    public function historyOf(User $user, ?array $statuses = null, ?string $search = null): LengthAwarePaginator
    {
        return $this->ownedBy($user, $statuses, $search)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /** @param  string[]|null  $statuses */
    public function exportOf(User $user, ?array $statuses = null, ?string $search = null): StreamedResponse
    {
        return $this->csv->download('riwayat-donasi', $this->ownedBy($user, $statuses, $search), [
            'ID' => fn (Donation $row) => $row->id,
            'Order ID' => fn (Donation $row) => $row->order_id,
            'Kampanye' => fn (Donation $row) => $row->campaign?->title,
            'Jumlah' => fn (Donation $row) => $row->amount,
            'Status' => fn (Donation $row) => $row->status,
            'Metode Pembayaran' => fn (Donation $row) => $row->payment_type,
            'Anonim' => fn (Donation $row) => $row->is_anonymous || $user->hide_name,
            'Pesan' => fn (Donation $row) => $row->message,
            'Dibuat' => fn (Donation $row) => $row->created_at,
            'Dibayar' => fn (Donation $row) => $row->paid_at,
        ]);
    }

    /**
     * Dampak donasi pengguna. Hanya yang lunas, jadi donasi yang direfund otomatis berkurang lagi.
     *
     * @return array{total_donated: int, campaigns_count: int, donations_count: int}
     */
    public function impactOf(User $user): array
    {
        $totals = $this->ownedBy($user, [Donation::STATUS_PAID], null)
            ->toBase()
            ->selectRaw('COALESCE(SUM(amount), 0) as total_donated, COUNT(DISTINCT campaign_id) as campaigns_count, COUNT(*) as donations_count')
            ->first();

        return array_map('intval', (array) $totals);
    }

    /** @param  string[]|null  $statuses */
    private function ownedBy(User $user, ?array $statuses, ?string $search): Builder
    {
        return Donation::with(['campaign:id,title,slug,cover_image,status'])
            ->where('user_id', $user->id)
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, ['order_id', 'message', 'campaign.title']));
    }

    public function findByOrderId(string $orderId): Donation
    {
        return Donation::with(['campaign:id,title,slug,cover_image'])
            ->where('order_id', $orderId)
            ->firstOrFail();
    }

    /** Tanyakan status terbaru ke Midtrans bila donasi masih pending. */
    public function refreshStatus(Donation $donation): Donation
    {
        if ($donation->status !== Donation::STATUS_PENDING) {
            return $donation;
        }

        $payload = $this->midtrans->getTransactionStatus($donation->order_id);

        return $payload
            ? $this->payments->sync($donation, $payload)->load(['campaign:id,title,slug,cover_image'])
            : $donation;
    }

    private function generateOrderId(): string
    {
        return 'URN-' . now()->format('YmdHis') . '-' . strtoupper(Str::random(6));
    }

    private function snapPayload(Donation $donation, Campaign $campaign, User $donor): array
    {
        $frontendUrl = rtrim((string) config('app.frontend_url'), '/');

        return [
            'transaction_details' => [
                'order_id' => $donation->order_id,
                'gross_amount' => $donation->amount,
            ],
            'item_details' => [
                [
                    'id' => 'CMP-' . $campaign->id,
                    'price' => $donation->amount,
                    'quantity' => 1,
                    'name' => Str::limit($campaign->title, 48, ''),
                ],
            ],
            'customer_details' => [
                'first_name' => $donor->name,
                'email' => $donor->email,
                'phone' => $donor->phone ?? '',
            ],
            'callbacks' => [
                'finish' => "{$frontendUrl}/donations/{$donation->order_id}",
            ],
        ];
    }
}
