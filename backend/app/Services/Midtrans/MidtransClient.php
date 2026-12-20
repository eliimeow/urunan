<?php

namespace App\Services\Midtrans;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

/** Komunikasi HTTP dengan Midtrans. Tidak mengenal model atau database. */
class MidtransClient
{
    private const TIMEOUT_SECONDS = 30;

    public function createSnapTransaction(array $payload): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('MIDTRANS_SERVER_KEY belum dikonfigurasi.');
        }

        $response = $this->http()->post(config('midtrans.snap_api_url'), $payload);

        if (!$response->successful()) {
            throw new RuntimeException($response->json('error_messages.0') ?? 'Gagal membuat transaksi Midtrans.');
        }

        $data = $response->json();
        if (empty($data['token'])) {
            throw new RuntimeException('Snap token tidak ditemukan dari Midtrans.');
        }

        return $data;
    }

    public function getTransactionStatus(string $orderId): ?array
    {
        if (!$this->isConfigured()) {
            return null;
        }

        $url = rtrim(config('midtrans.status_api_url'), '/') . '/' . rawurlencode($orderId) . '/status';
        $response = $this->http()->get($url);

        return $response->successful() ? $response->json() : null;
    }

    /**
     * Tutup halaman pembayaran Snap supaya tidak bisa dibuka lagi.
     *
     * @return bool  False bila pembeli sudah memilih metode bayar, jadi transaksinya yang harus dibatalkan
     */
    public function cancelSnapSession(string $token): bool
    {
        $response = $this->http()->send('POST', config('midtrans.snap_api_url') . '/' . rawurlencode($token) . '/cancel');
        if ($response->serverError()) {
            $response->throw();
        }

        return $response->successful()
            || $response->status() === 404
            || Str::contains((string) $response->json('error_messages.0'), 'already canceled', true);
    }

    /** Batalkan transaksi yang belum dibayar. Hasilnya ditandai `status_code` di body, bukan status HTTP. */
    public function cancelTransaction(string $orderId): array
    {
        $url = rtrim(config('midtrans.status_api_url'), '/') . '/' . rawurlencode($orderId) . '/cancel';

        // Bukan post(): body kosongnya terkirim sebagai `[]`, dan Midtrans menjawabnya dengan error 500
        return (array) $this->http()->send('POST', $url)->json();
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

    /** Konfigurasi yang aman dikirim ke browser untuk membuka popup Snap. */
    public function browserConfig(): array
    {
        return [
            'client_key' => config('midtrans.client_key'),
            'snap_js_url' => config('midtrans.snap_js_url'),
        ];
    }

    private function isConfigured(): bool
    {
        return !empty(config('midtrans.server_key'));
    }

    private function http(): PendingRequest
    {
        return Http::withBasicAuth(config('midtrans.server_key'), '')
            ->acceptJson()
            ->timeout(self::TIMEOUT_SECONDS);
    }
}
