<?php

namespace Tests\Feature;

use App\Models\CampaignSave;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class SavedCampaignTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    public function test_user_saves_and_removes_campaigns(): void
    {
        $owner = $this->verifiedStudent();
        $first = $this->makeCampaign($owner);
        $second = $this->makeCampaign($owner);
        $this->actingAsRole('donor');

        foreach ([$first, $first, $second] as $campaign) {
            $this->putJson("/api/campaigns/{$campaign->id}/save", ['saved' => true])->assertOk()->assertJsonPath('is_saved', true);
        }
        $this->assertSame(2, CampaignSave::count());
        $this->getJson("/api/campaigns/{$first->slug}")->assertJsonPath('is_saved', true);
        $this->getJson('/api/my/saved-campaigns')->assertOk()->assertJsonPath('total', 2)->assertJsonPath('data.0.id', $second->id);

        $this->putJson("/api/campaigns/{$first->id}/save", ['saved' => false])->assertJsonPath('is_saved', false);
        $this->getJson('/api/my/saved-campaigns')->assertJsonPath('total', 1);

        $this->actingAsRole('donor');
        $this->getJson("/api/campaigns/{$second->slug}")->assertJsonPath('is_saved', false);
        $this->getJson('/api/my/saved-campaigns')->assertJsonPath('total', 0);
    }

    public function test_hidden_campaigns_cannot_be_saved_or_listed(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $this->actingAsRole('donor');
        $this->putJson("/api/campaigns/{$campaign->id}/save", ['saved' => true])->assertOk();

        $campaign->update(['status' => 'suspended']);
        $this->getJson('/api/my/saved-campaigns')->assertJsonPath('total', 0);
        $this->putJson("/api/campaigns/{$campaign->id}/save", ['saved' => true])->assertNotFound();
    }

    public function test_saving_requires_login(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());

        $this->putJson("/api/campaigns/{$campaign->id}/save", ['saved' => true])->assertUnauthorized();
        $this->getJson('/api/my/saved-campaigns')->assertUnauthorized();
        $this->getJson("/api/campaigns/{$campaign->slug}")->assertJsonPath('is_saved', false);
    }
}
