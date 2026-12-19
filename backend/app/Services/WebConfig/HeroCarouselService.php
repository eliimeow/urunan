<?php

namespace App\Services\WebConfig;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\HeroSlide;
use App\Models\User;
use App\Models\WebSetting;
use App\Services\Support\AuditLogger;
use App\Services\Support\FileStorage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

/** Hero carousel di landing page: slide, urutannya, dan pengaturan autoplay. */
class HeroCarouselService
{
    public function __construct(private FileStorage $files, private AuditLogger $audit, private WebSettingStore $settings)
    {
    }

    /**
     * Yang dilihat pengunjung: hanya slide yang tampil, sesuai urutan dan batas jumlah dari admin.
     *
     * @return array{settings: array<string, mixed>, slides: Collection<int, HeroSlide>}
     */
    public function forVisitors(): array
    {
        $settings = $this->settings->get(WebSetting::HERO_CAROUSEL);

        return [
            'settings' => $settings,
            'slides' => $this->orderedSlides()->visible()->limit($settings['max_slides'])->get(),
        ];
    }

    /**
     * Semua slide beserta kampanye yang bisa dipilih.
     *
     * @return array<string, mixed>
     */
    public function forAdmin(): array
    {
        return [
            'settings' => $this->settings->get(WebSetting::HERO_CAROUSEL),
            'slides' => $this->orderedSlides()->get(),
            'campaigns' => Campaign::open()->orderBy('title')->get(['id', 'title', 'slug']),
        ];
    }

    /** @param  array{autoplay: bool, interval_seconds: int, max_slides: int}  $settings */
    public function updateSettings(User $admin, array $settings): void
    {
        $this->settings->put($admin, WebSetting::HERO_CAROUSEL, $settings, 'hero_settings.updated');
    }

    public function create(User $admin, array $data, ?UploadedFile $image): HeroSlide
    {
        return DB::transaction(function () use ($admin, $data, $image) {
            $slide = HeroSlide::create($data + [
                'image' => $image ? $this->files->storePublic($image, 'hero') : null,
                'position' => (int) HeroSlide::max('position') + 1,
            ]);
            $this->audit->record($admin, 'hero_slide.created', $slide, null, $this->summary($slide));

            return $slide;
        });
    }

    public function update(User $admin, HeroSlide $slide, array $data, ?UploadedFile $image, bool $removeImage): HeroSlide
    {
        $oldImage = $slide->image;

        DB::transaction(function () use ($admin, $slide, $data, $image, $removeImage) {
            $old = $this->summary($slide);
            if ($image) {
                $data['image'] = $this->files->storePublic($image, 'hero');
            } elseif ($removeImage) {
                $data['image'] = null;
            }
            $slide->update($data);
            $this->audit->record($admin, 'hero_slide.updated', $slide, $old, $this->summary($slide));
        });

        if ($slide->image !== $oldImage) {
            $this->files->deletePublic($oldImage);
        }

        return $slide;
    }

    public function setActive(User $admin, HeroSlide $slide, bool $active): void
    {
        DB::transaction(function () use ($admin, $slide, $active) {
            $slide->update(['is_active' => $active]);
            $this->audit->record($admin, $active ? 'hero_slide.activated' : 'hero_slide.deactivated', $slide);
        });
    }

    public function delete(User $admin, HeroSlide $slide): void
    {
        DB::transaction(function () use ($admin, $slide) {
            $slide->delete();
            $this->audit->record($admin, 'hero_slide.deleted', $slide, $this->summary($slide));
        });

        $this->files->deletePublic($slide->image);
    }

    /** @param  int[]  $ids  Semua id slide sesuai urutan baru */
    public function reorder(User $admin, array $ids): void
    {
        DB::transaction(function () use ($admin, $ids) {
            $current = HeroSlide::orderBy('position')->orderBy('id')->lockForUpdate()->pluck('id')->all();

            // Daftar di layar admin sudah usang, misalnya admin lain baru menambah slide
            if (count($ids) !== count($current) || array_diff($current, $ids)) {
                throw new ApiException('Daftar slide sudah berubah. Muat ulang halaman lalu coba lagi.', 409);
            }

            foreach ($ids as $index => $id) {
                HeroSlide::whereKey($id)->update(['position' => $index + 1]);
            }
            $this->audit->record($admin, 'hero_slides.reordered', $this->settings->row(WebSetting::HERO_CAROUSEL), ['order' => $current], ['order' => $ids]);
        });
    }

    private function orderedSlides(): Builder
    {
        return HeroSlide::with([
            'campaign.category:id,name,slug,icon',
            'campaign.user:id,name,avatar',
            'campaign.user.studentProfile:user_id,university,major,verification_status',
        ])->orderBy('position')->orderBy('id');
    }

    /** @return array<string, mixed> */
    private function summary(HeroSlide $slide): array
    {
        return $slide->only([
            'label', 'headline', 'headline_highlight', 'description', 'image', 'illustration',
            'campaign_id', 'card_title', 'card_info', 'ctas', 'is_active',
        ]);
    }
}
