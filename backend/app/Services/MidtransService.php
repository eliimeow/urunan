<?php

namespace App\Services;

use App\Models\Campaign;
use App\Models\Donation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class MidtransService
{
    public function createSnapTransaction(array $payload): array
    {
        $serverKey = config('midtrans.server_key');
        if (empty($serverKey)) {
            throw new RuntimeException('MIDTRANS_SERVER_KEY belum dikonfigurasi.');
        }

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->timeout(30)
            ->post(config('midtrans.snap_api_url'), $payload);

        if (!$response->successful()) {
            $message = $response->json('error_messages.0') ?? 'Gagal membuat transaksi Midtrans.';
            throw new RuntimeException($message);
        }

        $data = $response->json();
        if (empty($data['token'])) {
            throw new RuntimeException('Snap token tidak ditemukan dari Midtrans.');
        }

        return $data;
    }

    public function getTransactionStatus(string $orderId): ?array
    {
        $serverKey = config('midtrans.server_key');
        if (empty($serverKey)) {
            return null;
        }

        $url = rtrim(config('midtrans.status_api_url'), '/') . '/' . rawurlencode($orderId) . '/status';
        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->timeout(30)
            ->get($url);

        if (!$response->successful()) {
            return null;
        }

        return $response->json();
    }

    public function verifySignature(array $payload): bool
    {
        $expected = hash(
            'sha512',
            ($payload['order_id'] ?? '') .
            ($payload['status_code'] ?? '') .
            ($payload['gross_amount'] ?? '') .
            config('midtrans.server_key')
        );

        return hash_equals($expected, (string) ($payload['signature_key'] ?? ''));
    }

    public function mapStatus(string $txStatus, string $fraudStatus = ''): string
    {
        if ($txStatus === 'capture') {
            return $fraudStatus === 'accept' ? 'paid' : 'pending';
        }

        return match ($txStatus) {
            'settlement' => 'paid',
            'pending' => 'pending',
            'deny' => 'failed',
            'cancel' => 'cancelled',
            'expire' => 'expired',
            'refund', 'partial_refund' => 'refunded',
            default => 'pending',
        };
    }

    public function syncDonationStatus(Donation $donation, array $midtransPayload): Donation
    {
        $txStatus = (string) ($midtransPayload['transaction_status'] ?? '');
        $fraudStatus = (string) ($midtransPayload['fraud_status'] ?? '');
        $newStatus = $this->mapStatus($txStatus, $fraudStatus);

        return DB::transaction(function () use ($donation, $midtransPayload, $txStatus, $fraudStatus, $newStatus) {
            /** @var Donation $lockedDonation */
            $lockedDonation = Donation::where('id', $donation->id)->lockForUpdate()->firstOrFail();
            $previousStatus = $lockedDonation->status;

            $lockedDonation->update([
                'status' => $newStatus,
                'payment_type' => $midtransPayload['payment_type'] ?? $lockedDonation->payment_type,
                'midtrans_transaction_id' => $midtransPayload['transaction_id'] ?? $lockedDonation->midtrans_transaction_id,
                'midtrans_transaction_status' => $txStatus ?: $lockedDonation->midtrans_transaction_status,
                'midtrans_fraud_status' => $fraudStatus ?: $lockedDonation->midtrans_fraud_status,
                'paid_at' => $newStatus === 'paid' && !$lockedDonation->paid_at ? now() : $lockedDonation->paid_at,
            ]);

            if ($previousStatus !== 'paid' && $newStatus === 'paid') {
                /** @var Campaign $campaign */
                $campaign = Campaign::where('id', $lockedDonation->campaign_id)->lockForUpdate()->firstOrFail();
                $campaign->increment('collected_amount', $lockedDonation->amount);
                $campaign->increment('donors_count');
            } elseif ($previousStatus === 'paid' && $newStatus === 'refunded') {
                /** @var Campaign $campaign */
                $campaign = Campaign::where('id', $lockedDonation->campaign_id)->lockForUpdate()->firstOrFail();
                $campaign->update([
                    'collected_amount' => max(0, $campaign->collected_amount - $lockedDonation->amount),
                    'donors_count' => max(0, $campaign->donors_count - 1),
                ]);
            }

            return $lockedDonation->fresh();
        });
    }
}
