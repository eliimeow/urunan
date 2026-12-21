<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\HeroSlide;
use App\Models\StoredFile;
use Database\Seeders\HeroSlideSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class HeroCarouselTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private const URL = '/api/admin/web-config/hero';

    private function payload(array $overrides = []): array
    {
        return $overrides + [
            'label' => 'Kesehatan',
            'headline' => 'Bantu Mereka Pulih',
            'description' => 'Deskripsi singkat.',
            'illustration' => 'friends',
            'is_active' => '1',
            'ctas' => [$this->cta()],
        ];
    }

    private function cta(array $overrides = []): array
    {
        return $overrides + ['placement' => 'content', 'label' => 'Donasi', 'target' => 'internal', 'href' => '/leaderboard'];
    }

    private function makeSlide(array $attributes = []): HeroSlide
    {
        return HeroSlide::create($attributes + ['position' => 1, 'is_active' => true] + $this->payload());
    }

    private function visibleHeadlines(): array
    {
        return array_column($this->getJson('/api/home')->assertOk()->json('hero.slides'), 'headline');
    }

    /** @return array<int, array{string, string}>  Semua endpoint admin */
    private function endpoints(HeroSlide $slide): array
    {
        return [
            ['GET', self::URL],
            ['PUT', self::URL . '/settings'],
            ['PUT', self::URL . '/slides/order'],
            ['POST', self::URL . '/slides'],
            ['POST', self::URL . "/slides/{$slide->id}"],
            ['PUT', self::URL . "/slides/{$slide->id}/active"],
            ['DELETE', self::URL . "/slides/{$slide->id}"],
        ];
    }

    public function test_guests_cannot_manage_the_carousel(): void
    {
        $slide = $this->makeSlide();

        foreach ($this->endpoints($slide) as [$method, $url]) {
            $this->json($method, $url)->assertUnauthorized();
        }
        $this->assertModelExists($slide);
    }

    public function test_only_admins_can_manage_the_carousel(): void
    {
        $slide = $this->makeSlide();

        foreach (['donor', 'student'] as $role) {
            $this->actingAsRole($role);
            foreach ($this->endpoints($slide) as [$method, $url]) {
                $this->json($method, $url)->assertForbidden();
            }
        }
        $this->assertModelExists($slide);
    }

    public function test_visitors_only_get_active_slides_in_configured_order(): void
    {
        $this->makeSlide(['headline' => 'Kedua', 'position' => 2]);
        $this->makeSlide(['headline' => 'Pertama', 'position' => 1]);
        $this->makeSlide(['headline' => 'Nonaktif', 'position' => 3, 'is_active' => false]);

        $this->assertSame(['Pertama', 'Kedua'], $this->visibleHeadlines());
    }

    public function test_slides_use_live_campaign_data_and_hide_closed_campaigns(): void
    {
        $owner = $this->verifiedStudent();
        $open = $this->makeCampaign($owner);
        $this->makeSlide(['headline' => 'Buka', 'campaign_id' => $open->id]);
        $this->makeSlide(['headline' => 'Suspend', 'campaign_id' => $this->makeCampaign($owner, ['status' => 'suspended'])->id]);
        $this->makeSlide(['headline' => 'Lewat', 'campaign_id' => $this->makeCampaign($owner, ['deadline_at' => now()->subDay()])->id]);
        $deleted = $this->makeCampaign($owner);
        $this->makeSlide(['headline' => 'Dihapus', 'campaign_id' => $deleted->id]);
        $deleted->delete();
        $open->update(['collected_amount' => 250000]);

        $this->assertSame(['Buka'], $this->visibleHeadlines());
        $this->getJson('/api/home')->assertJsonPath('hero.slides.0.campaign.collected_amount', 250000);
    }

    public function test_settings_are_saved_and_limit_the_number_of_slides(): void
    {
        $this->getJson('/api/home')
            ->assertJsonPath('hero.settings', ['autoplay' => true, 'interval_seconds' => 7, 'max_slides' => 5])
            ->assertJsonPath('hero.slides', []);
        foreach ([1, 2, 3] as $position) {
            $this->makeSlide(['position' => $position]);
        }
        $this->actingAsRole('admin');

        $this->putJson(self::URL . '/settings', ['autoplay' => true, 'interval_seconds' => 1, 'max_slides' => 0])
            ->assertJsonValidationErrors(['interval_seconds', 'max_slides']);
        $this->putJson(self::URL . '/settings', ['autoplay' => false, 'interval_seconds' => 6, 'max_slides' => 2])->assertOk();

        $this->getJson('/api/home')
            ->assertJsonPath('hero.settings', ['autoplay' => false, 'interval_seconds' => 6, 'max_slides' => 2])
            ->assertJsonCount(2, 'hero.slides');
    }

    public function test_admin_creates_updates_and_deletes_a_slide_with_its_image(): void
    {
        $this->makeSlide(['position' => 4]);
        $this->actingAsRole('admin');

        $id = $this->post(self::URL . '/slides', $this->payload([
            'card_title' => 'Kartu',
            'image' => $this->fakeImage(),
            'ctas' => [$this->cta(), $this->cta(['placement' => 'card', 'target' => 'external', 'href' => 'https://contoh.id/a?b=1'])],
        ]), ['Accept' => 'application/json'])->assertCreated()->assertJsonPath('slide.position', 5)->json('slide.id');

        $slide = HeroSlide::findOrFail($id);
        $this->assertSame('https://contoh.id/a?b=1', $slide->ctas[1]['href']);
        $oldImage = $slide->image;
        $this->get($oldImage)->assertOk();

        // Kolom yang dikosongkan ikut terhapus, gambar tetap bila tidak disentuh
        $this->postJson(self::URL . "/slides/{$id}", $this->payload(['headline' => 'Baru']))->assertOk();
        $slide->refresh();
        $this->assertSame(['Baru', null, $oldImage], [$slide->headline, $slide->card_title, $slide->image]);

        $this->post(self::URL . "/slides/{$id}", $this->payload(['image' => $this->fakeImage()]), ['Accept' => 'application/json'])->assertOk();
        $this->assertNotSame($oldImage, $slide->refresh()->image);
        $this->assertSame(1, StoredFile::count());

        $this->postJson(self::URL . "/slides/{$id}", $this->payload(['remove_image' => '1']))->assertOk();
        $this->assertNull($slide->refresh()->image);
        $this->assertSame(0, StoredFile::count());

        $this->deleteJson(self::URL . "/slides/{$id}")->assertOk();
        $this->assertModelMissing($slide);
        $this->assertSame(
            ['hero_slide.created', 'hero_slide.updated', 'hero_slide.updated', 'hero_slide.updated', 'hero_slide.deleted'],
            AuditLog::orderBy('id')->pluck('action')->all()
        );
    }

    #[DataProvider('unsafeLinks')]
    public function test_unsafe_or_mismatched_links_are_rejected(string $target, string $href): void
    {
        $this->actingAsRole('admin');

        $this->postJson(self::URL . '/slides', $this->payload(['ctas' => [$this->cta(['target' => $target, 'href' => $href])]]))
            ->assertJsonValidationErrors('ctas.0.href');
        $this->assertSame(0, HeroSlide::count());
    }

    public static function unsafeLinks(): array
    {
        return [
            ['external', 'http://contoh.id'],
            ['external', 'javascript:alert(1)'],
            ['external', 'https://'],
            ['external', '/leaderboard'],
            ['internal', 'https://contoh.id'],
            ['internal', '//contoh.id'],
            ['internal', '/\\contoh.id'],
            ['internal', 'javascript:alert(1)'],
            ['internal', 'leaderboard'],
        ];
    }

    public function test_slide_content_rules(): void
    {
        $this->actingAsRole('admin');
        $closed = $this->makeCampaign($this->verifiedStudent(), ['status' => 'completed']);
        $send = fn (array $overrides) => $this->postJson(self::URL . '/slides', $this->payload($overrides));

        $send(['ctas' => []])->assertJsonValidationErrors('ctas');
        $send(['ctas' => array_fill(0, 3, $this->cta())])->assertJsonValidationErrors('ctas');
        $send(['ctas' => [$this->cta(['placement' => 'card'])]])->assertJsonValidationErrors('ctas');
        $send(['illustration' => null])->assertJsonValidationErrors('illustration');
        $send(['headline_highlight' => 'Lain'])->assertJsonValidationErrors('headline_highlight');
        $send(['campaign_id' => $closed->id])->assertJsonValidationErrors('campaign_id');
        $send(['headline_highlight' => 'Pulih'])->assertCreated();

        // Slide yang sudah memakai kampanye itu tetap bisa disunting
        $slide = $this->makeSlide(['campaign_id' => $closed->id]);
        $this->postJson(self::URL . "/slides/{$slide->id}", $this->payload(['campaign_id' => $closed->id]))->assertOk();
    }

    public function test_admin_toggles_and_reorders_slides(): void
    {
        $a = $this->makeSlide(['headline' => 'A', 'position' => 1]);
        $b = $this->makeSlide(['headline' => 'B', 'position' => 2]);
        $c = $this->makeSlide(['headline' => 'C', 'position' => 3]);
        $this->actingAsRole('admin');

        $this->putJson(self::URL . '/slides/order', ['ids' => [$c->id, $a->id, $b->id]])->assertOk();
        $this->assertSame(['C', 'A', 'B'], $this->visibleHeadlines());

        // Daftar yang usang tidak boleh mengacak urutan
        $this->putJson(self::URL . '/slides/order', ['ids' => [$a->id, $b->id]])->assertStatus(409);
        $this->putJson(self::URL . "/slides/{$a->id}/active", ['is_active' => false])->assertOk();
        $this->assertSame(['C', 'B'], $this->visibleHeadlines());
        $this->getJson(self::URL)->assertOk()->assertJsonCount(3, 'slides');
    }

    public function test_seeder_fills_an_empty_carousel_once(): void
    {
        $this->makeCampaign($this->verifiedStudent());

        $this->seed(HeroSlideSeeder::class);
        $this->seed(HeroSlideSeeder::class);

        $this->assertSame(2, HeroSlide::count());
        $this->assertCount(2, $this->visibleHeadlines());
    }
}
