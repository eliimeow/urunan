<?php

namespace Database\Seeders;

use App\Models\Campaign;
use App\Models\HeroSlide;
use App\Services\Support\SafeLink;
use Illuminate\Database\Seeder;

/**
 * Slide awal hero. Dilewati bila sudah ada slide, agar susunan admin tidak tertimpa.
 *
 * Pasang:  php artisan db:seed --class=HeroSlideSeeder
 */
class HeroSlideSeeder extends Seeder
{
    /** [judul, akhir judul yang digarisbawahi] untuk tiap slide kampanye */
    private const HEADLINES = [
        ['Bantu Mahasiswa Bertahan & Terus Kuliah', 'Terus Kuliah'],
        ['Sedikit dari Anda, Besar bagi Mereka', 'bagi Mereka'],
        ['Teman Sekampus Butuh Uluran Tangan', 'Uluran Tangan'],
    ];

    public function run(): void
    {
        if (HeroSlide::exists()) {
            return;
        }

        $campaigns = Campaign::open()
            ->with('category')
            ->orderByDesc('is_featured')
            ->orderBy('deadline_at')
            ->limit(count(self::HEADLINES))
            ->get();

        $slides = $campaigns->map(fn (Campaign $campaign, int $i) => [
            'label' => $i === 0 ? 'Gotong Royong Mahasiswa Indonesia' : $campaign->category->name,
            'headline' => self::HEADLINES[$i][0],
            'headline_highlight' => self::HEADLINES[$i][1],
            'description' => $i === 0
                ? 'Uang makan yang habis, biaya berobat, sampai UKT yang belum lunas. Pilih mahasiswa yang ingin Anda bantu.'
                : mb_substr($campaign->short_description, 0, 250),
            'illustration' => 'friends',
            'campaign_id' => $campaign->id,
            'ctas' => [
                $this->cta('content', 'Mulai Berdonasi', '#kampanye'),
                $this->cta('content', 'Galang Dana', '/dashboard'),
                $this->cta('card', 'Donasi', "/campaigns/{$campaign->slug}/donate"),
                $this->cta('card', 'Baca Cerita', "/campaigns/{$campaign->slug}"),
            ],
        ])->push([
            'label' => 'Untuk Mahasiswa',
            'headline' => 'Sedang Kesulitan? Galang Dana di Sini',
            'headline_highlight' => 'di Sini',
            'description' => 'Verifikasi diri dengan KTM, tulis cerita Anda, dan ajukan kampanye. Admin meninjau sebelum tayang.',
            'illustration' => 'jar',
            'ctas' => [
                $this->cta('content', 'Ajukan Kampanye', '/dashboard'),
                $this->cta('content', 'Lihat Leaderboard', '/leaderboard'),
            ],
        ]);

        foreach ($slides as $index => $slide) {
            HeroSlide::create($slide + ['position' => $index + 1]);
        }
    }

    /** @return array<string, string> */
    private function cta(string $placement, string $label, string $href): array
    {
        return ['placement' => $placement, 'label' => $label, 'target' => SafeLink::INTERNAL, 'href' => $href];
    }
}
