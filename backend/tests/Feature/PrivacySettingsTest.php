<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\Concerns\ReadsCsv;
use Tests\TestCase;

class PrivacySettingsTest extends TestCase
{
    use CreatesDomainData, ReadsCsv, RefreshDatabase;

    private User $owner;
    private User $budi;
    private Campaign $campaign;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = $this->verifiedStudent();
        $this->campaign = $this->makeCampaign($this->owner);
        $this->budi = $this->makeUser('donor', ['name' => 'Budi']);
        $sari = $this->makeUser('donor', ['name' => 'Sari']);
        foreach ([[$this->budi, 70000], [$this->budi, 20000], [$sari, 10000]] as [$donor, $amount]) {
            $this->makeDonation($this->campaign, $donor, ['amount' => $amount, 'status' => 'paid', 'paid_at' => now(), 'message' => 'Semangat']);
        }
    }

    private function leaderboard(string $period): array
    {
        return array_map(
            fn ($row) => [(int) $row['rank_no'], $row['user_id'], $row['donor_name'], (int) $row['total_donated']],
            $this->getJson("/api/leaderboard?period={$period}")->assertOk()->json('leaderboard')
        );
    }

    public function test_settings_are_saved_one_at_a_time(): void
    {
        $this->putJson('/api/auth/settings', ['hide_name' => true])->assertUnauthorized();

        $this->actingAsUser($this->budi);
        $this->getJson('/api/auth/me')->assertJsonPath('user.hide_name', false)->assertJsonPath('user.hide_from_leaderboard', false);
        $this->putJson('/api/auth/settings', ['hide_name' => true])->assertOk()->assertJsonPath('user.hide_name', true);
        $this->putJson('/api/auth/settings', ['hide_from_leaderboard' => true, 'role' => 'admin'])->assertOk()
            ->assertJsonPath('user.hide_name', true)->assertJsonPath('user.hide_from_leaderboard', true)->assertJsonPath('user.role', 'donor');
        $this->putJson('/api/auth/settings', ['hide_name' => false])->assertOk()->assertJsonPath('user.hide_name', false);
        $this->putJson('/api/auth/settings', [])->assertStatus(422);
        $this->putJson('/api/auth/settings', ['hide_name' => 'mungkin'])->assertStatus(422);
    }

    public function test_hidden_donor_leaves_leaderboard_but_keeps_name_on_donations(): void
    {
        $this->budi->update(['hide_from_leaderboard' => true]);

        foreach (['all', 'month'] as $period) {
            $this->assertSame([[1, 'Sari', 10000]], array_map(fn ($row) => [$row[0], $row[2], $row[3]], $this->leaderboard($period)), $period);
        }
        $this->assertContains('Budi', array_column($this->getJson('/api/home')->json('recent_donations'), 'donor_name'));
    }

    public function test_hidden_name_is_masked_everywhere_public_including_past_donations(): void
    {
        $this->budi->update(['hide_name' => true]);

        foreach (['/api/home', "/api/campaigns/{$this->campaign->slug}", "/api/campaigns/{$this->campaign->id}/donations"] as $url) {
            $body = $this->getJson($url)->assertOk()->getContent();
            $this->assertStringNotContainsString('Budi', $body, $url);
        }
        $names = array_column($this->getJson("/api/campaigns/{$this->campaign->id}/donations")->json('data'), 'donor_name');
        sort($names);
        $this->assertSame(['Orang Baik', 'Orang Baik', 'Sari'], $names);

        foreach (['all', 'month'] as $period) {
            $this->assertSame([1, null, 'Orang Baik', 90000], $this->leaderboard($period)[0], $period);
        }
    }

    public function test_avatar_is_public_unless_name_is_hidden(): void
    {
        $avatar = 'https://example.com/budi.jpg';
        $this->budi->update(['avatar' => $avatar]);
        $anonymous = $this->makeDonation($this->campaign, $this->budi, [
            'amount' => 5000, 'status' => 'paid', 'paid_at' => now(), 'is_anonymous' => true,
        ]);
        $donations = "/api/campaigns/{$this->campaign->id}/donations";

        $avatars = array_column($this->getJson($donations)->json('data'), 'avatar', 'id');
        $this->assertNull($avatars[$anonymous->id]);
        $this->assertCount(2, array_keys($avatars, $avatar, true));
        $this->assertContains($avatar, array_column($this->getJson('/api/home')->json('recent_donations'), 'avatar'));
        foreach (['all', 'month'] as $period) {
            $this->getJson("/api/leaderboard?period={$period}")->assertJsonPath('leaderboard.0.avatar', $avatar);
        }

        $this->budi->update(['hide_name' => true]);
        foreach ([$donations, '/api/home', '/api/leaderboard?period=all', '/api/leaderboard?period=month'] as $url) {
            $this->assertStringNotContainsString('budi.jpg', $this->getJson($url)->assertOk()->getContent(), $url);
        }
    }

    public function test_toggling_setting_never_reveals_anonymous_donation(): void
    {
        $anonymous = $this->makeDonation($this->campaign, $this->budi, [
            'amount' => 500000, 'status' => 'paid', 'paid_at' => now(), 'is_anonymous' => true,
        ]);
        $this->actingAsUser($this->budi);

        foreach ([true, false, true, false] as $hidden) {
            $this->putJson('/api/auth/settings', ['hide_name' => $hidden])->assertOk();

            $names = array_column($this->getJson("/api/campaigns/{$this->campaign->id}/donations")->json('data'), 'donor_name', 'id');
            $this->assertSame('Orang Baik', $names[$anonymous->id]);
            // Donasi yang dibuat dengan nama mengikuti pengaturan
            $this->assertSame($hidden ? 0 : 2, count(array_keys($names, 'Budi')));
            $this->assertTrue($anonymous->fresh()->is_anonymous);
            // Nominal donasi anonim juga tidak pernah ikut ke leaderboard
            $this->assertSame(90000, $this->leaderboard('all')[0][3]);
        }
    }

    public function test_campaign_owner_cannot_see_hidden_name(): void
    {
        $this->budi->update(['hide_name' => true]);
        $this->actingAsUser($this->owner);

        $stats = $this->getJson("/api/my/campaigns/{$this->campaign->id}/stats?days=7")->assertOk()->json();

        $this->assertSame(['Sari'], array_column($stats['top_donors'], 'name'));
        $today = $stats['series'][6];
        $this->assertSame([100000, 3, 90000, 2], [$today['amount'], $today['donors'], $today['anonymous_amount'], $today['anonymous_donors']]);
        $this->assertSame(3, $stats['donors_count']);
    }

    public function test_exports_mark_hidden_names(): void
    {
        $this->budi->update(['hide_name' => true]);

        $this->actingAsUser($this->budi);
        $this->assertSame(['Ya', 'Ya'], array_column($this->readCsv('/api/my/donations/export'), 'Anonim'));
        $this->actingAsRole('admin');
        $this->assertEquals(['Budi' => 'Ya', 'Sari' => 'Tidak'], array_column($this->readCsv('/api/admin/web-config/messages/export'), 'Anonim', 'Donatur'));
    }
}
