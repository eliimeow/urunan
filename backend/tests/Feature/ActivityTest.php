<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class ActivityTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private User $owner;
    private User $donor;
    private Campaign $health;
    private Campaign $education;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(now()->startOfSecond());
        $this->owner = $this->verifiedStudent();
        $this->donor = $this->makeUser();
        $this->health = $this->makeCampaign($this->owner);
        $this->education = $this->makeCampaign($this->owner, [
            'title' => 'Bayar UKT',
            'category_id' => $this->makeCategory('pendidikan')->id,
        ]);
    }

    private function activities(string $query = ''): array
    {
        return $this->getJson("/api/my/activities?{$query}")->assertOk()->json('data');
    }

    private function react(Campaign $campaign, ?string $type): void
    {
        $this->postJson("/api/campaigns/{$campaign->id}/reaction", ['type' => $type])->assertOk();
    }

    public function test_requires_login(): void
    {
        $this->getJson('/api/my/activities')->assertUnauthorized();
    }

    public function test_lists_only_own_activities_latest_first(): void
    {
        $this->makeDonation($this->health, $this->makeUser());
        $this->actingAsUser($this->donor);
        $this->travel(1)->minutes();
        $this->react($this->health, 'like');
        $this->travel(1)->minutes();
        $donation = $this->makeDonation($this->education, $this->donor, ['status' => 'paid']);
        $this->travel(1)->minutes();
        // Berganti reaksi: tetap satu baris dan naik ke atas
        $this->react($this->health, 'dislike');

        $rows = $this->activities();
        $this->assertSame(['dislike', 'donation'], array_column($rows, 'type'));
        $this->assertSame(now()->toJSON(), $rows[0]['occurred_at']);
        $this->assertNull($rows[0]['donation']);
        $this->assertSame(['order_id' => $donation->order_id, 'amount' => 50000, 'status' => 'paid'], $rows[1]['donation']);
        $this->assertSame(
            ['id' => $this->education->id, 'title' => 'Bayar UKT', 'slug' => $this->education->slug, 'category' => 'Pendidikan'],
            $rows[1]['campaign']
        );

        $this->react($this->health, null);
        $this->assertSame(['donation'], array_column($this->activities(), 'type'));
    }

    public function test_filters_by_type_category_and_search(): void
    {
        $this->actingAsUser($this->donor);
        $this->makeDonation($this->health, $this->donor);
        $this->makeDonation($this->education, $this->donor);
        $this->react($this->health, 'like');
        $this->react($this->education, 'dislike');

        $this->assertCount(4, $this->activities());
        $this->assertSame(['Bantu Biaya Obat'], array_column(array_column($this->activities('status=like'), 'campaign'), 'title'));
        $this->assertCount(2, $this->activities('status=donation'));
        $this->assertCount(0, $this->activities('status=campaign'));

        foreach (["category={$this->education->category_id}", 'q=ukt', 'q=PENDIDIKAN', "q=%23{$this->education->id}"] as $query) {
            $titles = array_column(array_column($this->activities($query), 'campaign'), 'title');
            $this->assertSame(['Bayar UKT', 'Bayar UKT'], $titles, $query);
        }
        $this->assertSame(['dislike'], array_column($this->activities("status=dislike&category={$this->education->category_id}&q=ukt"), 'type'));
        $this->assertSame([], $this->activities("category={$this->health->category_id}&q=ukt"));

        $this->getJson('/api/my/activities?status=lainnya')->assertStatus(422);
        $this->getJson('/api/my/activities?category=abc')->assertStatus(422);
    }

    public function test_owner_sees_created_campaigns_and_updates(): void
    {
        $this->travel(1)->minutes();
        $this->health->updates()->create(['title' => 'Obat dibeli', 'content' => 'Isi']);
        $this->actingAsUser($this->owner);

        $rows = $this->activities();
        $this->assertSame(['update', 'campaign', 'campaign'], array_column($rows, 'type'));
        $this->assertSame('Obat dibeli', $rows[0]['update_title']);
        $this->assertCount(1, $this->activities('status=update&q=obat'));
        $this->assertCount(1, $this->activities("status=campaign&category={$this->health->category_id}"));
    }

    public function test_hidden_or_deleted_campaign_stays_listed_without_link(): void
    {
        $this->actingAsUser($this->donor);
        $this->makeDonation($this->health, $this->donor);
        $this->makeDonation($this->education, $this->donor);
        $this->health->update(['status' => 'suspended']);
        $this->education->delete();

        $campaigns = array_column($this->activities(), 'campaign');
        $this->assertCount(2, $campaigns);
        $this->assertSame([null, null], array_column($campaigns, 'slug'));
        $this->assertCount(1, $this->activities('q=ukt'));
    }

    public function test_paginates_across_types(): void
    {
        $this->actingAsUser($this->donor);
        foreach (range(1, 15) as $_) {
            $this->makeDonation($this->health, $this->donor);
        }
        $this->react($this->health, 'like');

        $this->getJson('/api/my/activities')->assertJsonPath('total', 16)->assertJsonPath('last_page', 2)->assertJsonCount(15, 'data');
        $this->assertCount(1, $this->activities('page=2'));
    }
}
