<?php

namespace App\Services\Support;

use App\Models\CampaignAppeal;
use App\Models\SuspensionAppeal;
use Illuminate\Http\UploadedFile;
use Symfony\Component\HttpFoundation\Response;

/** Berkas pendukung banding, sama untuk suspend akun dan suspend kampanye. */
class AppealAttachments
{
    public const MAX_FILES = 3;
    public const MAX_KILOBYTES = 5120;

    public function __construct(private FileStorage $files)
    {
    }

    /**
     * @param  UploadedFile[]  $files
     * @return array<int, array{id: string, name: string}>
     */
    public function store(array $files): array
    {
        return array_map(fn (UploadedFile $file) => [
            'id' => $this->files->storePrivate($file, 'appeal-attachments'),
            'name' => FileStorage::displayName($file),
        ], array_values($files));
    }

    /** Hapus banding beserta berkasnya. */
    public function deleteWithAppeal(SuspensionAppeal|CampaignAppeal $appeal): void
    {
        $appeal->delete();
        foreach ($appeal->attachments as $attachment) {
            $this->files->deletePrivate($attachment['id']);
        }
    }

    /** Hanya berkas milik banding ini, supaya file privat lain tidak bisa dibuka lewat sini. */
    public function response(SuspensionAppeal|CampaignAppeal $appeal, string $fileId): Response
    {
        abort_unless(in_array($fileId, array_column($appeal->attachments, 'id'), true), 404);

        return $this->files->privateResponse($fileId);
    }
}
