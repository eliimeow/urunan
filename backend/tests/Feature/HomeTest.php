<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class HomeTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    public function test_stats_only_count_paid_donations_and_open_campaigns(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner, ['collected_amount' => 100000]);
        $this->makeCampaign($owner, ['deadline_at' => now()->subDay()]);
        $this->makeCampaign($owner, ['status' => 'completed', 'collected_amount' => 1000]);
        $donor = $this->makeUser();
        $this->makeDonation($campaign, $donor, ['status' => 'paid', 'paid_at' => now()]);
        $this->makeDonation($campaign, $donor, ['status' => 'paid', 'paid_at' => now()]);
        $this->makeDonation($campaign, $this->makeUser());

        $this->getJson('/api/home')->assertOk()->assertJsonPath('stats', [
            'total_raised' => 100000,
            'donors_count' => 1,
            'donations_count' => 2,
            'active_campaigns' => 1,
        ]);
    }

    public function test_spotlight_lists_open_campaigns_with_featured_first(): void
    {
        $owner = $this->verifiedStudent();
        $this->makeCampaign($owner, ['slug' => 'nanti', 'deadline_at' => now()->addDays(9)]);
        $this->makeCampaign($owner, ['slug' => 'segera', 'deadline_at' => now()->addDay()]);
        $this->makeCampaign($owner, ['slug' => 'unggulan', 'is_featured' => true]);
        $this->makeCampaign($owner, ['slug' => 'lewat', 'is_featured' => true, 'deadline_at' => now()->subDay()]);
        $this->makeCampaign($owner, ['slug' => 'suspend', 'status' => 'suspended']);

        $slugs = array_column($this->getJson('/api/home')->assertOk()->json('spotlight'), 'slug');

        $this->assertSame(['unggulan', 'segera', 'nanti'], $slugs);
    }

    public function test_recent_donations_mask_anonymous_donors_and_hide_unpublished_campaigns(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner, ['slug' => 'obat']);
        $suspended = $this->makeCampaign($owner, ['status' => 'suspended']);
        $donor = $this->makeUser('donor', ['name' => 'Siti']);
        $this->makeDonation($campaign, $donor, ['status' => 'paid', 'paid_at' => now()->subHour()]);
        $this->makeDonation($campaign, $donor, ['status' => 'paid', 'paid_at' => now(), 'is_anonymous' => true]);
        $this->makeDonation($suspended, $donor, ['status' => 'paid', 'paid_at' => now()]);
        $this->makeDonation($campaign, $donor);

        $response = $this->getJson('/api/home')->assertOk()
            ->assertJsonCount(2, 'recent_donations')
            ->assertJsonPath('recent_donations.0.donor_name', 'Hamba Allah')
            ->assertJsonPath('recent_donations.1.donor_name', 'Siti')
            ->assertJsonPath('recent_donations.1.campaign.slug', 'obat');

        $this->assertArrayNotHasKey('user_id', $response->json('recent_donations.0'));
    }
}
