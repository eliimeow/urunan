<?php

namespace App\Services\Donation;

use App\Exceptions\ApiException;
use App\Exceptions\PaymentRejectedException;
use App\Models\Campaign;
use App\Models\Donation;
use App\Models\User;
use App\Services\Midtrans\MidtransClient;
use App\Services\Midtrans\PaymentInstruction;
use App\Services\Support\CsvExporter;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Client\HttpClientException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class DonationService
{
    private const PER_PAGE = 15;
    private const PAYMENT_EXPIRY_HOURS = 24;
    private const GATEWAY_DOWN = 'Layanan pembayaran sedang tidak bisa dihubungi. Silakan coba lagi nanti.';

    /** Kolom kampanye yang ikut dikirim; status dan tenggatnya menentukan boleh tidaknya donasi lagi. */
    private const CAMPAIGN = 'campaign:id,title,slug,cover_image,status,deadline_at';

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
     * Catat donasi berstatus pending lalu buat tagihannya di Midtrans.
     *
     * @param  array<string, mixed>  $data  Data tervalidasi dari StoreDonationRequest
     */
    public function donate(Campaign $campaign, User $donor, array $data): Donation
    {
        // Di luar transaksi database karena bisa menunggu jawaban Midtrans
        $this->ensureNoPending($this->pendingOf($donor));

        $donation = DB::transaction(function () use ($campaign, $donor, $data) {
            // Kunci pengguna agar dua permintaan bersamaan tidak sama-sama membuat donasi
            User::lockForUpdate()->findOrFail($donor->id);
            $this->ensureNoPending($this->pendingQuery($donor)->first());

            return Donation::create([
                'order_id' => $this->generateOrderId(),
                'campaign_id' => $campaign->id,
                'user_id' => $donor->id,
                'is_anonymous' => (bool) ($data['is_anonymous'] ?? false),
                'message' => $data['message'] ?? null,
                'amount' => $data['amount'],
                'status' => Donation::STATUS_PENDING,
                'expired_at' => now()->addHours(self::PAYMENT_EXPIRY_HOURS),
            ]);
        });

        try {
            $this->requestPayment($donation, $campaign, $donor, $data['payment_method']);
        } catch (Throwable $e) {
            $donation->update(['status' => Donation::STATUS_FAILED]);

            report($e);
            // Pesan lain bisa memuat detail internal, misalnya SQL atau nama konfigurasi
            $message = $e instanceof PaymentRejectedException ? $e->getMessage() : self::GATEWAY_DOWN;

            throw new ApiException($message, 502, ['order_id' => $donation->order_id]);
        }

        return $donation->fresh();
    }

    /** Donasi yang masih harus dibayar atau dibatalkan sebelum pengguna bisa berdonasi lagi. */
    public function pendingOf(User $user): ?Donation
    {
        foreach ($this->pendingQuery($user)->get() as $donation) {
            $donation = $this->settle($donation);
            if ($donation->status === Donation::STATUS_PENDING) {
                return $donation;
            }
        }

        return null;
    }

    public function cancel(Donation $donation): Donation
    {
        $this->ensureStillPending($donation);

        try {
            $sessionClosed = !$donation->snap_token || $this->midtrans->cancelSnapSession($donation->snap_token);
            $result = $this->midtrans->cancelTransaction($donation->order_id);
        } catch (HttpClientException $e) {
            report($e);
            throw new ApiException(self::GATEWAY_DOWN, 502);
        }

        $code = (string) ($result['status_code'] ?? '');
        if ($code === '200') {
            return $this->payments->sync($donation, $result);
        }

        // 404: metode bayarnya belum dipilih, jadi cukup halaman Snap-nya yang ditutup
        if ($code === '404' && $sessionClosed) {
            $donation = $this->payments->closePending($donation, Donation::STATUS_CANCELLED);
            if ($donation->status === Donation::STATUS_CANCELLED) {
                return $donation;
            }
        }

        // Ditolak Midtrans, biasanya karena sudah dibayar sebelum notifikasinya sampai
        $donation = $this->settle($donation);
        $this->ensureStillPending($donation);

        // Kartunya ditolak: tidak ada yang perlu dibatalkan selain halaman Snap-nya
        if ($sessionClosed && $donation->midtrans_transaction_status === 'deny') {
            return $this->payments->closePending($donation, Donation::STATUS_CANCELLED);
        }
        throw new ApiException('Donasi belum bisa dibatalkan. Silakan coba lagi sebentar lagi.', 502);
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
            'Dikembalikan' => fn (Donation $row) => $row->refunded_amount,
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
        return Donation::with([self::CAMPAIGN])
            ->where('user_id', $user->id)
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, ['order_id', 'message', 'campaign.title']));
    }

    public function findByOrderId(string $orderId): Donation
    {
        return Donation::with([self::CAMPAIGN])
            ->where('order_id', $orderId)
            ->firstOrFail();
    }

    /**
     * Tanyakan status terbaru ke Midtrans bila donasi masih pending. Midtrans tidak mengirim kabar bila halaman
     * Snap kedaluwarsa sebelum dibayar, jadi donasi seperti itu ditutup di sini.
     */
    public function refreshStatus(Donation $donation): Donation
    {
        if ($donation->status !== Donation::STATUS_PENDING) {
            return $donation;
        }

        $payload = $this->midtrans->getTransactionStatus($donation->order_id, $donation->snap_token);

        if ($payload) {
            $donation = $this->payments->sync($donation, $payload)->load([self::CAMPAIGN]);
        }

        return in_array($donation->midtrans_transaction_status, [null, 'deny'], true) && $donation->expired_at?->isPast()
            ? $this->payments->closePending($donation, Donation::STATUS_EXPIRED)
            : $donation;
    }

    private function pendingQuery(User $user): Builder
    {
        return Donation::with([self::CAMPAIGN])
            ->where('user_id', $user->id)
            ->where('status', Donation::STATUS_PENDING)
            ->orderBy('id');
    }

    /** Seperti refreshStatus(), tetapi gangguan di Midtrans tidak menggagalkan permintaan pengguna. */
    private function settle(Donation $donation): Donation
    {
        try {
            return $this->refreshStatus($donation);
        } catch (HttpClientException $e) {
            report($e);

            return $donation;
        }
    }

    private function ensureNoPending(?Donation $pending): void
    {
        if ($pending) {
            throw new ApiException(
                'Anda masih punya donasi yang menunggu pembayaran. Selesaikan atau batalkan dulu sebelum berdonasi lagi.',
                409,
                ['order_id' => $pending->order_id]
            );
        }
    }

    private function ensureStillPending(Donation $donation): void
    {
        if ($donation->status !== Donation::STATUS_PENDING) {
            throw new ApiException(
                $donation->status === Donation::STATUS_PAID
                    ? 'Pembayaran donasi ini sudah diterima, jadi tidak bisa dibatalkan.'
                    : 'Donasi ini sudah tidak menunggu pembayaran.'
            );
        }
    }

    private function generateOrderId(): string
    {
        return 'URN-' . now()->format('YmdHis') . '-' . strtoupper(Str::random(6));
    }

    private function requestPayment(Donation $donation, Campaign $campaign, User $donor, string $method): void
    {
        $option = config('midtrans.payment_methods')[$method];
        $bill = $this->billPayload($donation, $campaign, $donor);

        if (isset($option['charge'])) {
            $transaction = $this->midtrans->charge($option['charge'] + $bill + [
                'custom_expiry' => ['expiry_duration' => self::PAYMENT_EXPIRY_HOURS, 'unit' => 'hour'],
            ]);
            $donation->update(['payment_instruction' => PaymentInstruction::fromTransaction($transaction, $method)]);
            $this->payments->sync($donation, $transaction);

            return;
        }

        $snap = $this->midtrans->createSnapTransaction($bill + ($option['params'] ?? []) + [
            // Hanya satu metode yang diaktifkan, jadi Snap langsung membuka pembayarannya tanpa menu pilihan
            'enabled_payments' => [$option['snap']],
            'callbacks' => [
                'finish' => rtrim((string) config('app.frontend_url'), '/') . "/donations/{$donation->order_id}",
            ],
        ]);
        $donation->update([
            'snap_token' => $snap['token'],
            'snap_redirect_url' => $snap['redirect_url'] ?? null,
            'payment_instruction' => PaymentInstruction::make($method),
        ]);

        if ($option['has_code'] ?? false) {
            $this->requestSnapCode($donation, $option['snap']);
        }
    }

    /** Bila gagal, donasinya tetap bisa dibayar di halaman Midtrans. */
    private function requestSnapCode(Donation $donation, string $snapMethod): void
    {
        try {
            $this->midtrans->chooseSnapMethod($donation->snap_token, $snapMethod);
            $this->refreshStatus($donation);
        } catch (HttpClientException $e) {
            report($e);
        }
    }

    private function billPayload(Donation $donation, Campaign $campaign, User $donor): array
    {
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
        ];
    }
}
