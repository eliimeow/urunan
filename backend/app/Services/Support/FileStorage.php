<?php

namespace App\Services\Support;

use App\Exceptions\ApiException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Satu-satunya tempat yang tahu disk penyimpanan file.
 * Untuk pindah ke S3 atau CDN, cukup ubah kelas ini.
 */
class FileStorage
{
    private const PUBLIC_DISK = 'public';
    private const PRIVATE_DISK = 'local';

    /** Simpan file publik (sampul, gambar, bukti transfer) dan kembalikan path URL-nya. */
    public function storePublic(UploadedFile $file, string $directory): string
    {
        return '/storage/' . $file->store($directory, self::PUBLIC_DISK);
    }

    /** Hapus file dari path URL yang dikembalikan storePublic(). */
    public function deletePublic(string $path): void
    {
        Storage::disk(self::PUBLIC_DISK)->delete(Str::after($path, '/storage/'));
    }

    /** Simpan file privat (KTM, selfie, dokumen medis) dan kembalikan path di disk. */
    public function storePrivate(UploadedFile $file, string $directory): string
    {
        return $file->store("private/{$directory}", self::PRIVATE_DISK);
    }

    public function privateResponse(?string $path): StreamedResponse
    {
        if (!$path || !Storage::disk(self::PRIVATE_DISK)->exists($path)) {
            throw new ApiException('File tidak ditemukan.', 404);
        }

        return Storage::disk(self::PRIVATE_DISK)->response($path);
    }
}
