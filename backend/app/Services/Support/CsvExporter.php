<?php

namespace App\Services\Support;

use DateTimeInterface;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Unduhan CSV untuk daftar di panel admin dan riwayat pengguna. */
class CsvExporter
{
    private const CHUNK = 500;

    /**
     * Kirim semua baris yang cocok, terbaru dulu dan bertahap agar hemat memori.
     *
     * @param  Builder  $query  Tanpa orderBy; urutannya selalu berdasarkan id
     * @param  array<string, callable>  $columns  Judul kolom => fungsi pengambil nilai dari model
     */
    public function download(string $name, Builder $query, array $columns): StreamedResponse
    {
        return response()->streamDownload(function () use ($query, $columns) {
            $output = fopen('php://output', 'w');
            // BOM agar Excel membaca huruf non-ASCII dengan benar
            fwrite($output, "\xEF\xBB\xBF");
            fputcsv($output, array_keys($columns), ',', '"', '');

            foreach ($query->lazyByIdDesc(self::CHUNK) as $row) {
                fputcsv($output, array_map(fn (callable $value) => $this->cell($value($row)), array_values($columns)), ',', '"', '');
            }
            fclose($output);
        }, $name . '-' . now()->format('Y-m-d') . '.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function cell(mixed $value): mixed
    {
        return match (true) {
            $value instanceof DateTimeInterface => $value->format('Y-m-d H:i:s'),
            is_bool($value) => $value ? 'Ya' : 'Tidak',
            // Cegah teks dari pengguna (misalnya nama "=HYPERLINK(...)") dijalankan sebagai rumus di Excel
            is_string($value) && preg_match('/^[=+\-@\t\r]/', $value) === 1 => "'" . $value,
            default => $value,
        };
    }
}
