<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\Donation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class ThankYouCardTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private Campaign $campaign;
    private User $donor;

    protected function setUp(): void
    {
        parent::setUp();
        $this->campaign = $this->makeCampaign($this->verifiedStudent(), ['title' => 'Biaya Obat Sari']);
        $this->campaign->category->update(['icon' => 'heart-pulse']);
        $this->donor = $this->makeUser('donor', ['name' => 'Budi Santoso']);
    }

    private function donation(array $attributes = []): Donation
    {
        return $this->makeDonation($this->campaign, $this->donor, $attributes + ['status' => 'paid', 'paid_at' => now()]);
    }

    private function card(Donation $donation)
    {
        return $this->getJson("/api/donations/{$donation->order_id}/thank-you-card");
    }

    public function test_card_matches_its_donation(): void
    {
        $donation = $this->donation(['amount' => 150000, 'paid_at' => '2026-03-04 05:06:07']);
        $this->actingAsUser($this->donor);

        $this->card($donation)->assertOk()->assertExactJson(['card' => [
            'id' => $donation->id,
            'order_id' => $donation->order_id,
            'donor_name' => 'Budi Santoso',
            'is_name_hidden' => false,
            'amount' => 150000,
            'paid_at' => $donation->paid_at->toJSON(),
            'tier' => ['key' => 'junior', 'level' => 2] + config('tiers')[1],
            'campaign' => ['title' => 'Biaya Obat Sari', 'slug' => $this->campaign->slug, 'category_icon' => 'heart-pulse'],
        ]]);
        // Membuka kartu berkali-kali tidak mengubah atau menambah donasi
        $this->card($donation)->assertOk();
        $this->assertSame(1, Donation::count());
        $this->assertEquals($donation->getAttributes(), $donation->fresh()->getAttributes());
    }

    public function test_only_paid_donations_have_a_card(): void
    {
        $paid = $this->donation();
        $this->actingAsUser($this->donor);

        foreach (['pending', 'failed', 'expired', 'cancelled', 'refunded'] as $status) {
            $this->card($this->donation(['status' => $status]))->assertNotFound()
                ->assertExactJson(['message' => 'Thank You Card hanya tersedia untuk donasi yang berhasil.']);
        }
        $this->assertSame([$paid->id], array_column($this->getJson('/api/my/thank-you-cards')->assertOk()->json('data'), 'id'));
    }

    public function test_cards_are_private_to_their_donor(): void
    {
        $donation = $this->donation();

        $this->card($donation)->assertUnauthorized();
        $this->getJson('/api/my/thank-you-cards')->assertUnauthorized();
        foreach (['donor', 'student', 'admin'] as $role) {
            $this->actingAsRole($role);
            $this->card($donation)->assertForbidden();
            $this->getJson("/api/my/thank-you-cards?user_id={$this->donor->id}")->assertOk()->assertJsonCount(0, 'data');
        }
    }

    public function test_privacy_settings_are_followed(): void
    {
        $anonymous = $this->donation(['is_anonymous' => true]);
        $public = $this->donation();
        $this->actingAsUser($this->donor);

        $this->card($anonymous)->assertJsonPath('card.is_name_hidden', true);
        $this->card($public)->assertJsonPath('card.is_name_hidden', false)->assertJsonPath('card.tier.key', 'junior');

        $this->donor->update(['hide_name' => true, 'hide_tier' => true]);
        $this->card($public)->assertJsonPath('card.is_name_hidden', true)->assertJsonPath('card.tier', null);
        $this->getJson('/api/my/thank-you-cards')->assertJsonPath('data.0.tier', null);
    }

    public function test_hidden_or_deleted_campaign_keeps_its_title_without_a_link(): void
    {
        $donation = $this->donation();
        $this->actingAsUser($this->donor);

        $this->campaign->update(['status' => 'suspended']);
        $this->card($donation)->assertJsonPath('card.campaign.title', 'Biaya Obat Sari')->assertJsonPath('card.campaign.slug', null);
        $this->campaign->update(['status' => 'active']);
        $this->campaign->delete();
        $this->card($donation)->assertOk()->assertJsonPath('card.campaign.title', 'Biaya Obat Sari')->assertJsonPath('card.campaign.slug', null);
    }

    public function test_collection_is_newest_first_and_paged(): void
    {
        $ids = collect(range(1, 11))->map(fn (int $day) => $this->donation(['paid_at' => now()->subDays(20 - $day)])->id)->reverse()->values();
        $this->actingAsUser($this->donor);

        $first = $this->getJson('/api/my/thank-you-cards')->assertOk()->assertJsonPath('total', 11)->assertJsonPath('last_page', 2);
        $this->assertSame($ids->take(9)->all(), array_column($first->json('data'), 'id'));
        $this->assertSame($ids->slice(9)->values()->all(), array_column($this->getJson('/api/my/thank-you-cards?page=2')->json('data'), 'id'));
    }
}
