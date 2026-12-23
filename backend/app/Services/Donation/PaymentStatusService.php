<?php

namespace App\Services\Donation;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\Donation;
use App\Models\MidtransNotification;
use App\Services\Midtrans\MidtransClient;
use App\Services\Midtrans\PaymentInstruction;
use App\Services\Notification\NotificationService;
use Illuminate\Support\Facades\DB;

/** Menerapkan status pembayaran Midtrans ke donasi dan total kampanye. */
class PaymentStatusService
{
    public function __construct(private MidtransClient $midtrans, private NotificationService $notifications)
    {
    }

    /** Proses webhook. Semua notifikasi dicatat, termasuk yang signature-nya salah. */
    public function handleNotification(array $payload): void
    {
        $orderId = (string) ($payload['order_id'] ?? '');
        $signatureValid = $this->midtrans->verifySignature($payload);

        $notification = MidtransNotification::create([
            'order_id' => $orderId ?: 'UNKNOWN',
            'transaction_status' => $payload['transaction_status'] ?? null,
            'status_code' => $payload['status_code'] ?? null,
            'gross_amount' => $payload['gross_amount'] ?? null,
            'signature_valid' => $signatureValid,
            'payload' => $payload,
            'created_at' => now(),
        ]);

        if (!$signatureValid) {
            throw new ApiException('Invalid signature.', 400);
        }

        $donation = Donation::where('order_id', $orderId)->first();
        if (!$donation) {
            throw new ApiException('Order not found.', 404);
        }

        $this->sync($donation, $payload);
        $notification->update(['processed_at' => now()]);
    }

    public function sync(Donation $donation, array $payload): Donation
    {
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? '');
        $newStatus = $this->mapStatus($transactionStatus, $fraudStatus);

        // Di halaman Snap, kartu yang ditolak boleh dicoba lagi pada tagihan yang sama
        if ($transactionStatus === 'deny' && $donation->snap_token) {
            $newStatus = Donation::STATUS_PENDING;
        }

        return DB::transaction(function () use ($donation, $payload, $transactionStatus, $fraudStatus, $newStatus) {
            // Kunci baris agar notifikasi yang datang bersamaan tidak dihitung dua kali
            $locked = Donation::where('id', $donation->id)->lockForUpdate()->firstOrFail();

            if (!$this->canTransition($locked, $newStatus)) {
                return $locked;
            }

            $countedBefore = $this->countedAmount($locked);
            $paidAmount = $locked->amount + $locked->refunded_amount;
            $refunded = $this->refundedTotal($locked, $transactionStatus, $payload);
            if ($refunded >= $paidAmount) {
                $newStatus = Donation::STATUS_REFUNDED;
            }

            $locked->update([
                'status' => $newStatus,
                'amount' => $newStatus === Donation::STATUS_REFUNDED ? $paidAmount : $paidAmount - $refunded,
                'refunded_amount' => $refunded,
                'payment_type' => $payload['payment_type'] ?? $locked->payment_type,
                'payment_instruction' => PaymentInstruction::complete($locked->payment_instruction, $payload),
                'midtrans_transaction_id' => $payload['transaction_id'] ?? $locked->midtrans_transaction_id,
                'midtrans_transaction_status' => $transactionStatus ?: $locked->midtrans_transaction_status,
                'midtrans_fraud_status' => $fraudStatus ?: $locked->midtrans_fraud_status,
                'paid_at' => $newStatus === Donation::STATUS_PAID && !$locked->paid_at ? now() : $locked->paid_at,
            ]);

            $countedAfter = $this->countedAmount($locked);
            $this->applyToCampaign($locked->campaign_id, $countedBefore, $countedAfter);
            if ($countedBefore === 0 && $countedAfter > 0) {
                $this->notifications->donationReceived($locked);
            }

            return $locked->fresh();
        });
    }

    /** Tutup donasi yang tidak punya transaksi di Midtrans, kecuali statusnya sudah berubah lebih dulu. */
    public function closePending(Donation $donation, string $status): Donation
    {
        Donation::whereKey($donation->id)->where('status', Donation::STATUS_PENDING)->update(['status' => $status]);

        return $donation->refresh();
    }

    private function mapStatus(string $transactionStatus, string $fraudStatus): string
    {
        return match ($transactionStatus) {
            'capture' => $fraudStatus === 'accept' ? Donation::STATUS_PAID : Donation::STATUS_PENDING,
            // Yang direfund sebagian tetap lunas; nominalnya yang berkurang
            'settlement', 'partial_refund' => Donation::STATUS_PAID,
            'deny' => Donation::STATUS_FAILED,
            'cancel' => Donation::STATUS_CANCELLED,
            'expire' => Donation::STATUS_EXPIRED,
            'refund' => Donation::STATUS_REFUNDED,
            default => Donation::STATUS_PENDING,
        };
    }

    /**
     * Notifikasi Midtrans bisa datang terlambat atau tidak berurutan. Donasi lunas hanya
     * boleh dibatalkan atau direfund, dan sesudah itu statusnya final. Donasi yang sudah ditutup
     * tidak boleh kembali menunggu, karena akan menahan donasi berikutnya.
     */
    private function canTransition(Donation $donation, string $newStatus): bool
    {
        if ($donation->status === Donation::STATUS_PAID) {
            return $newStatus === Donation::STATUS_PAID || in_array($newStatus, Donation::REVERSED_STATUSES, true);
        }

        $isClosed = in_array($donation->status, [Donation::STATUS_CANCELLED, Donation::STATUS_EXPIRED], true);
        if ($isClosed && $newStatus === Donation::STATUS_PENDING) {
            return false;
        }

        // Refund selalu final, walaupun kabar lunasnya baru sampai sesudahnya
        $wasReversed = $donation->status === Donation::STATUS_REFUNDED
            || ($donation->status === Donation::STATUS_CANCELLED && $donation->paid_at !== null);

        return !$wasReversed;
    }

    /**
     * Total yang sudah dikembalikan ke donatur. `refund_amount` dari Midtrans adalah jumlah semua refund sejauh
     * ini, dan kabarnya bisa berulang atau terlambat; karena itu diambil yang terbesar, bukan ditambahkan.
     */
    private function refundedTotal(Donation $donation, string $transactionStatus, array $payload): int
    {
        return match ($transactionStatus) {
            'refund' => $donation->amount + $donation->refunded_amount,
            'partial_refund' => max($donation->refunded_amount, (int) ($payload['refund_amount'] ?? 0)),
            default => $donation->refunded_amount,
        };
    }

    /** Nominal donasi ini yang sedang terhitung di kampanyenya; `paid_at` menandai donasi yang pernah lunas. */
    private function countedAmount(Donation $donation): int
    {
        $isCounted = $donation->paid_at !== null && !in_array($donation->status, Donation::REVERSED_STATUSES, true);

        return $isCounted ? $donation->amount : 0;
    }

    /** Hanya selisihnya yang diterapkan, sehingga kabar yang sama tidak dihitung dua kali. */
    private function applyToCampaign(int $campaignId, int $before, int $after): void
    {
        if ($before === $after) {
            return;
        }

        $campaign = Campaign::where('id', $campaignId)->lockForUpdate()->firstOrFail();
        $campaign->update([
            'collected_amount' => max(0, $campaign->collected_amount + $after - $before),
            'donors_count' => max(0, $campaign->donors_count + (int) ($after > 0) - (int) ($before > 0)),
        ]);
    }
}
