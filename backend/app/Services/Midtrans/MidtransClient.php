<?php

namespace App\Services\Midtrans;

use App\Exceptions\PaymentRejectedException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

/** Komunikasi HTTP dengan Midtrans. Tidak mengenal model atau database. */
class MidtransClient
{
    private const TIMEOUT_SECONDS = 30;

    /** Buat tagihan yang kode bayarnya ditampilkan sendiri. Hasilnya ditandai `status_code` di body, bukan status HTTP. */
    public function charge(array $payload): array
    {
        $this->ensureConfigured();

        $data = (array) $this->http()->post(rtrim(config('midtrans.core_api_url'), '/') . '/charge', $payload)->json();

        $code = (string) ($data['status_code'] ?? '');
        if (!in_array($code, ['200', '201'], true)) {
            throw $this->rejection($code, $data['validation_messages'][0] ?? $data['status_message'] ?? null);
        }

        return $data;
    }

    /** Buat halaman pembayaran di Midtrans, untuk metode yang tidak didukung Core API. */
    public function createSnapTransaction(array $payload): array
    {
        $this->ensureConfigured();

        $response = $this->http()->post(config('midtrans.snap_api_url'), $payload);

        if (!$response->successful()) {
            throw $this->rejection((string) $response->status(), $response->json('error_messages.0'));
        }

        $data = $response->json();
        if (empty($data['token'])) {
            throw new RuntimeException('Snap token tidak ditemukan dari Midtrans.');
        }

        return $data;
    }

    /** Pilih metode bayar di sesi Snap, seperti yang dilakukan halaman Midtrans saat dibuka. Kodenya dibaca dari statusnya. */
    public function chooseSnapMethod(string $token, string $method): void
    {
        $this->http()
            ->post(config('midtrans.snap_charge_url') . '/' . rawurlencode($token) . '/charge', ['payment_type' => $method])
            ->throw();
    }

    /**
     * Status transaksi, atau null bila metode bayarnya belum dipilih. Transaksi DANA dari halaman Snap tidak dikenal
     * Core API walaupun sudah lunas, jadi statusnya ditanyakan ke sesi Snap-nya.
     */
    public function getTransactionStatus(string $orderId, ?string $snapToken = null): ?array
    {
        if (!$this->isConfigured()) {
            return null;
        }

        $url = rtrim(config('midtrans.core_api_url'), '/') . '/' . rawurlencode($orderId) . '/status';
        $response = $this->http()->get($url);

        if ($snapToken && !$response->json('transaction_status')) {
            $response = $this->http()->get(config('midtrans.snap_api_url') . '/' . rawurlencode($snapToken) . '/status');
        }

        return $response->successful() && $response->json('transaction_status') ? $response->json() : null;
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
        $url = rtrim(config('midtrans.core_api_url'), '/') . '/' . rawurlencode($orderId) . '/cancel';

        // Bukan post(): body kosongnya terkirim sebagai `[]`, dan Midtrans menjawabnya dengan error 500
        return (array) $this->http()->send('POST', $url)->json();
    }

    public function verifySignature(array $payload): bool
    {
        // Dengan kunci kosong, siapa pun bisa menghitung sendiri signature yang cocok
        if (!$this->isConfigured()) {
            return false;
        }

        $expected = hash(
            'sha512',
            ($payload['order_id'] ?? '') .
            ($payload['status_code'] ?? '') .
            ($payload['gross_amount'] ?? '') .
            config('midtrans.server_key')
        );

        return hash_equals($expected, (string) ($payload['signature_key'] ?? ''));
    }

    /** Hanya penolakan (4xx) yang boleh dilihat donatur, kecuali soal kunci server (401). */
    private function rejection(string $code, ?string $message): RuntimeException
    {
        return $message !== null && str_starts_with($code, '4') && $code !== '401'
            ? new PaymentRejectedException($message)
            : new RuntimeException("Midtrans gagal membuat tagihan (kode {$code}): {$message}");
    }

    private function ensureConfigured(): void
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('MIDTRANS_SERVER_KEY belum dikonfigurasi.');
        }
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
