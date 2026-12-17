<?php

namespace App\Services\Campaign;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\CampaignImage;
use App\Services\Support\FileStorage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class CampaignImageService
{
    public const MAX_PER_UPLOAD = 5;
    public const MAX_PER_CAMPAIGN = 10;

    public function __construct(private FileStorage $files)
    {
    }

    /** @param  UploadedFile[]  $images */
    public function add(Campaign $campaign, array $images): void
    {
        DB::transaction(function () use ($campaign, $images) {
            $locked = Campaign::lockForUpdate()->findOrFail($campaign->id);

            if ($locked->images()->count() + count($images) > self::MAX_PER_CAMPAIGN) {
                throw new ApiException('Maksimal ' . self::MAX_PER_CAMPAIGN . ' foto per kampanye.');
            }

            foreach ($images as $image) {
                $locked->images()->create(['path' => $this->files->storePublic($image, 'campaigns/gallery')]);
            }

            // Kampanye tanpa sampul memakai foto pertamanya agar kartu di beranda juga bergambar
            if (!$locked->cover_image) {
                $locked->update(['cover_image' => $locked->images()->value('path')]);
            }
        });
    }

    public function delete(Campaign $campaign, CampaignImage $image): void
    {
        DB::transaction(function () use ($campaign, $image) {
            $locked = Campaign::lockForUpdate()->findOrFail($campaign->id);
            $image->delete();

            if ($locked->cover_image === $image->path) {
                $locked->update(['cover_image' => $locked->images()->value('path')]);
            }
        });

        $this->files->deletePublic($image->path);
    }
}
