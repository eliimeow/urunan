<?php

namespace App\Services\Support;

use App\Exceptions\ApiException;
use App\Models\StoredFile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

/**
 * Satu-satunya tempat yang tahu di mana file disimpan: tabel stored_files di PostgreSQL.
 * Kolom lain hanya menyimpan referensi: URL publik (storePublic) atau id file (storePrivate).
 */
class FileStorage
{
    /** Awalan URL file publik; juga dipakai untuk membedakan file unggahan dari URL luar (mis. foto Google). */
    public const PUBLIC_URL_PREFIX = '/api/files/';

    /** Hanya tipe ini yang boleh tampil langsung di browser; lainnya dipaksa diunduh. */
    private const INLINE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

    /** Simpan file publik (sampul, galeri, foto profil, bukti transfer) dan kembalikan URL-nya. */
    public function storePublic(UploadedFile $file, string $directory): string
    {
        return self::PUBLIC_URL_PREFIX . $this->store($file, $directory, StoredFile::PUBLIC);
    }

    /** Apakah nilai ini URL file publik hasil storePublic()? */
    public static function isPublicUrl(?string $path): bool
    {
        return $path !== null && str_starts_with($path, self::PUBLIC_URL_PREFIX);
    }

    /** Hapus file dari URL yang dikembalikan storePublic(). Nilai lain (URL luar, path lama) diabaikan. */
    public function deletePublic(?string $path): void
    {
        if (self::isPublicUrl($path)) {
            StoredFile::where('visibility', StoredFile::PUBLIC)->whereKey(Str::before(Str::after($path, self::PUBLIC_URL_PREFIX), '?'))->delete();
        }
    }

    /** Simpan file privat (KTM, selfie, dokumen medis) dan kembalikan id-nya. */
    public function storePrivate(UploadedFile $file, string $directory): string
    {
        return $this->store($file, $directory, StoredFile::PRIVATE);
    }

    public function deletePrivate(?string $id): void
    {
        if ($id !== null && Str::isUuid($id)) {
            StoredFile::where('visibility', StoredFile::PRIVATE)->whereKey($id)->delete();
        }
    }

    /** Sajikan file privat. Pemanggil wajib sudah memeriksa hak aksesnya. */
    public function privateResponse(?string $id): Response
    {
        return $this->respond($id, StoredFile::PRIVATE, null);
    }

    /** Sajikan file publik dengan ETag; isi file tidak pernah berubah untuk id yang sama. */
    public function publicResponse(string $id, ?string $ifNoneMatch): Response
    {
        return $this->respond($id, StoredFile::PUBLIC, $ifNoneMatch);
    }

    /** Nama berkas untuk ditampilkan. Nama dari perangkat pengguna bisa terlalu panjang, atau bukan UTF-8. */
    public static function displayName(UploadedFile $file): string
    {
        return mb_substr(mb_scrub($file->getClientOriginalName()), 0, 150);
    }

    private function store(UploadedFile $file, string $directory, string $visibility): string
    {
        $contents = (string) file_get_contents($file->getRealPath());
        $id = (string) Str::uuid();

        StoredFile::create([
            'id' => $id,
            'visibility' => $visibility,
            'directory' => $directory,
            'mime_type' => $file->getMimeType() ?: 'application/octet-stream',
            'size' => strlen($contents),
            'checksum' => hash('sha256', $contents),
            // Stream agar PDO mengirimnya sebagai LOB (bytea), bukan teks
            'data' => $this->toStream($contents),
        ]);

        return $id;
    }

    private function respond(?string $id, string $visibility, ?string $ifNoneMatch): Response
    {
        $meta = $id && Str::isUuid($id)
            ? StoredFile::select('id', 'mime_type', 'size', 'checksum')->where('visibility', $visibility)->find($id)
            : null;

        if (!$meta) {
            throw new ApiException('File tidak ditemukan.', 404);
        }

        $inline = in_array($meta->mime_type, self::INLINE_MIMES, true);
        $headers = [
            'ETag' => '"' . $meta->checksum . '"',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'; sandbox",
            'Cache-Control' => $visibility === StoredFile::PUBLIC ? 'public, max-age=31536000, immutable' : 'private, no-store',
        ];

        if ($ifNoneMatch !== null && trim($ifNoneMatch, '"W/ ') === $meta->checksum) {
            return response('', 304, $headers);
        }

        // Kolom biner baru dibaca saat benar-benar dibutuhkan
        $data = StoredFile::whereKey($id)->value('data');

        return response(is_resource($data) ? stream_get_contents($data) : (string) $data, 200, $headers + [
            'Content-Type' => $inline ? $meta->mime_type : 'application/octet-stream',
            'Content-Length' => (string) $meta->size,
            'Content-Disposition' => $inline ? 'inline' : 'attachment',
        ]);
    }

    /** @return resource */
    private function toStream(string $contents)
    {
        $stream = fopen('php://temp', 'r+b');
        fwrite($stream, $contents);
        rewind($stream);

        return $stream;
    }
}
