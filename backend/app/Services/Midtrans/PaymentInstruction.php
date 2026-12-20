<?php

namespace App\Services\Midtrans;

/** Menyeragamkan cara bayar dari jawaban Midtrans, yang nama kolomnya berbeda di tiap metode. */
class PaymentInstruction
{
    /**
     * Null bila jawabannya tidak memuat kode atau QR, misalnya metode yang dibayar di halaman Snap.
     *
     * @param  string|null  $method  Pilihan donatur; bila kosong, ditebak dari jawabannya (i.saku terbaca sebagai Indomaret)
     * @return array{method: string, code: ?string, biller_code: ?string, qr_url: ?string}|null
     */
    public static function fromTransaction(array $payload, ?string $method = null): ?array
    {
        $method ??= self::method($payload);
        $code = $payload['va_numbers'][0]['va_number']
            ?? $payload['permata_va_number']
            ?? $payload['bill_key']
            ?? $payload['payment_code']
            ?? null;
        $qrUrl = collect($payload['actions'] ?? [])->firstWhere('name', 'generate-qr-code')['url'] ?? null;

        if (!array_key_exists($method, config('midtrans.payment_methods')) || (!$code && !$qrUrl)) {
            return null;
        }

        return self::make($method, $code, $payload['biller_code'] ?? null, $qrUrl);
    }

    /**
     * Yang sudah punya kode dipakai terus, karena notifikasi berikutnya tidak memuat alamat QR. Yang belum dilengkapi
     * begitu kodenya diketahui.
     */
    public static function complete(?array $current, array $payload): ?array
    {
        return ($current['code'] ?? $current['qr_url'] ?? null)
            ? $current
            : self::fromTransaction($payload, $current['method'] ?? null) ?? $current;
    }

    /** @return array{method: string, code: ?string, biller_code: ?string, qr_url: ?string} */
    public static function make(string $method, ?string $code = null, ?string $billerCode = null, ?string $qrUrl = null): array
    {
        return ['method' => $method, 'code' => $code, 'biller_code' => $billerCode, 'qr_url' => $qrUrl];
    }

    private static function method(array $payload): string
    {
        return match ($payload['payment_type'] ?? null) {
            'qris' => 'qris',
            'echannel' => 'mandiri',
            'cstore' => strtolower((string) ($payload['store'] ?? '')),
            'bank_transfer' => isset($payload['permata_va_number']) ? 'permata' : (string) ($payload['va_numbers'][0]['bank'] ?? ''),
            default => '',
        };
    }
}
