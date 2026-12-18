<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\CampaignAppeal;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class CampaignSuspensionTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private const SUSPEND = ['tag' => 'scam', 'reason' => 'Dokumen medis diduga palsu'];
    private const APPEAL = ['message' => 'Dokumen asli, mohon ditinjau ulang.'];

    private User $owner;
    private User $admin;
    private Campaign $campaign;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = $this->verifiedStudent();
        $this->admin = $this->makeUser('admin', ['name' => 'Admin Budi']);
        $this->campaign = $this->makeCampaign($this->owner, ['deadline_at' => now()->addDays(60)]);
    }

    private function suspend(): void
    {
        $this->actingAsUser($this->admin);
        $this->postJson("/api/admin/campaigns/{$this->campaign->id}/suspend", self::SUSPEND)->assertOk();
    }

    private function appeal(): TestResponse
    {
        $this->actingAsUser($this->owner);

        return $this->postJson("/api/campaigns/{$this->campaign->id}/appeal", self::APPEAL);
    }

    private function review(array $data): TestResponse
    {
        $this->actingAsUser($this->admin);

        return $this->postJson('/api/admin/campaign-appeals/' . CampaignAppeal::max('id') . '/review', $data);
    }

    private function ownerView(): array
    {
        $this->actingAsUser($this->owner);

        return $this->getJson("/api/my/campaigns/{$this->campaign->id}")->assertOk()->json('campaign');
    }

    public function test_suspend_hides_campaign_and_stops_money(): void
    {
        $this->actingAsUser($this->admin);
        $url = "/api/admin/campaigns/{$this->campaign->id}/suspend";
        $this->postJson($url, ['tag' => 'x'])->assertStatus(422)->assertJsonValidationErrors(['tag', 'reason']);
        $this->postJson($url, self::SUSPEND)->assertOk()->assertJsonPath('suspension.admin.name', 'Admin Budi');
        $this->postJson($url, self::SUSPEND)->assertStatus(409);
        $this->assertDatabaseHas('audit_logs', ['action' => 'campaign.suspend', 'auditable_id' => $this->campaign->id]);

        $this->campaign->update(['collected_amount' => 100000]);
        $this->actingAsRole('donor');
        $this->getJson("/api/campaigns/{$this->campaign->slug}")->assertNotFound();
        $this->postJson("/api/campaigns/{$this->campaign->id}/donate", ['amount' => 50000])->assertStatus(422)
            ->assertJsonPath('message', 'Kampanye ini sedang tidak aktif menerima donasi.');
        $this->postJson($url, self::SUSPEND)->assertForbidden();

        $this->actingAsUser($this->owner);
        $this->postJson("/api/campaigns/{$this->campaign->id}/disbursements", ['amount' => 50000])
            ->assertStatus(403)->assertJsonPath('message', 'Dana tidak dapat dicairkan selama kampanye disuspend.');

        $view = $this->ownerView();
        $this->assertSame('suspended', $view['status']);
        $this->assertSame('scam', $view['suspension_view']['suspension']['tag']);
        $this->assertSame('Admin Budi', $view['suspension_view']['suspension']['suspended_by']);
        $this->assertTrue($view['suspension_view']['can_appeal']);
    }

    public function test_only_owner_can_appeal_and_withdraw(): void
    {
        $this->appeal()->assertStatus(409);
        $this->suspend();
        $url = "/api/campaigns/{$this->campaign->id}/appeal";

        $this->actingAsRole('student');
        $this->postJson($url, self::APPEAL)->assertForbidden();

        $this->appeal()->assertCreated();
        $this->appeal()->assertStatus(403)->assertJsonPath('appeal_block', 'pending');
        $this->deleteJson($url)->assertOk();
        $this->deleteJson($url)->assertNotFound();
        $this->assertTrue($this->ownerView()['suspension_view']['can_appeal']);
    }

    public function test_approved_appeal_reactivates_campaign_and_resets_cooldown(): void
    {
        $this->suspend();
        $this->appeal()->assertCreated();
        $this->actingAsUser($this->admin);
        $this->assertSame(1, $this->getJson('/api/admin/stats')->json('pending_campaign_appeals'));
        $this->getJson('/api/admin/campaign-appeals?status=pending')->assertJsonCount(1, 'appeals')
            ->assertJsonPath('appeals.0.suspension.campaign.title', $this->campaign->title);

        $this->review(['action' => 'reject', 'response' => 'Belum cukup'])->assertOk();
        $this->travel(8)->days();
        $this->appeal()->assertCreated();
        $this->review(['action' => 'approve'])->assertOk()->assertJsonPath('appeal.status', 'approved');
        $this->assertSame('active', $this->campaign->fresh()->status);
        $this->review(['action' => 'approve'])->assertStatus(409);

        // Suspend baru mulai dari nol, tanpa sisa cooldown
        $this->review(['action' => 'reject', 'response' => 'x'])->assertStatus(409);
        $this->suspend();
        $this->appeal()->assertCreated();
    }

    public function test_rejected_appeal_waits_a_week_and_permanent_ends_appeals(): void
    {
        $this->suspend();
        $this->appeal()->assertCreated();
        $this->review(['action' => 'reject'])->assertStatus(422);
        $this->review(['action' => 'reject', 'response' => 'Bukti kuat'])->assertOk()->assertJsonPath('appeal.status', 'rejected');

        $this->travel(6)->days();
        $this->appeal()->assertStatus(403)->assertJsonPath('appeal_block', 'cooldown');
        $this->travel(2)->days();
        $this->appeal()->assertCreated();

        $this->review(['action' => 'permanent', 'response' => 'Terbukti palsu'])->assertOk()->assertJsonPath('appeal.status', 'permanent');
        $this->actingAsUser($this->owner);
        $this->getJson('/api/my/campaigns')->assertJsonPath('campaigns.0.active_suspension.is_permanent', true);
        $this->travel(30)->days();
        $this->appeal()->assertStatus(403)->assertJsonPath('appeal_block', 'permanent');
        $this->assertSame('suspended', $this->campaign->fresh()->status);
    }

    public function test_admin_can_lift_directly(): void
    {
        $this->suspend();
        $this->appeal()->assertCreated();
        $this->actingAsUser($this->admin);
        $url = "/api/admin/campaigns/{$this->campaign->id}/unsuspend";
        $this->postJson($url)->assertOk();
        $this->postJson($url)->assertStatus(409);
        $this->assertSame('approved', CampaignAppeal::firstOrFail()->status);
        $this->assertSame('active', $this->campaign->fresh()->status);
    }

    public function test_admin_can_close_suspended_campaign(): void
    {
        $this->suspend();
        $this->appeal()->assertCreated();
        $this->actingAsUser($this->admin);
        $url = "/api/admin/campaigns/{$this->campaign->id}/review";
        $this->postJson($url, ['action' => 'toggle_featured'])->assertStatus(409);
        $this->postJson($url, ['action' => 'close'])->assertOk()->assertJsonPath('campaign.status', 'closed');

        // Banding yang menunggu ikut selesai dan kampanye tidak bisa diaktifkan lagi
        $this->assertSame('rejected', CampaignAppeal::firstOrFail()->status);
        $this->assertSame(0, $this->getJson('/api/admin/stats')->json('pending_campaign_appeals'));
        $this->postJson("/api/admin/campaigns/{$this->campaign->id}/unsuspend")->assertStatus(409);
        $this->assertNull($this->ownerView()['suspension_view']);
        $this->appeal()->assertStatus(409);
    }

    public function test_actions_must_match_campaign_status(): void
    {
        $this->actingAsUser($this->admin);
        $url = "/api/admin/campaigns/{$this->campaign->id}/review";
        $this->postJson($url, ['action' => 'approve'])->assertStatus(409);
        $this->postJson($url, ['action' => 'reject', 'rejection_reason' => 'x'])->assertStatus(409);

        $this->campaign->update(['status' => 'closed']);
        foreach (['close', 'toggle_featured'] as $action) {
            $this->postJson($url, ['action' => $action])->assertStatus(409);
        }
        $this->postJson("/api/admin/campaigns/{$this->campaign->id}/suspend", self::SUSPEND)->assertStatus(409);
    }

    public function test_admin_detail_contains_review_material(): void
    {
        $this->actingAsUser($this->admin);
        $this->getJson("/api/admin/campaigns/{$this->campaign->id}")->assertOk()
            ->assertJsonPath('campaign.story', 'Cerita')
            ->assertJsonStructure(['campaign' => ['category', 'user' => ['student_profile'], 'images', 'documents', 'updates']])
            ->assertJsonMissingPath('campaign.user.student_profile.account_number');

        $this->actingAsUser($this->owner);
        $this->getJson("/api/admin/campaigns/{$this->campaign->id}")->assertForbidden();
    }

    public function test_account_is_limited_to_three_active_campaigns(): void
    {
        $payload = [
            'category_id' => $this->makeCategory()->id, 'title' => 'Baru', 'short_description' => 'R', 'story' => 'C',
            'target_amount' => 100000, 'deadline_at' => now()->addDays(20)->toDateString(),
        ];
        $second = $this->makeCampaign($this->owner);
        $pending = $this->makeCampaign($this->owner, ['status' => 'pending_review', 'published_at' => null]);

        // Dua aktif: masih boleh membuat
        $this->actingAsUser($this->owner);
        $this->postJson('/api/campaigns', $payload)->assertCreated();

        // Yang disuspend tetap memakai jatah
        $third = $this->makeCampaign($this->owner);
        $this->suspend();
        $this->actingAsUser($this->owner);
        $this->postJson('/api/campaigns', $payload)->assertStatus(422)->assertJsonPath('code', 'campaign_limit_reached');
        $this->getJson('/api/my/campaigns')->assertJsonPath('active_count', 3)->assertJsonPath('active_limit', 3);

        // Admin juga tidak bisa meloloskan kampanye keempat
        $this->actingAsUser($this->admin);
        $approve = fn () => $this->postJson("/api/admin/campaigns/{$pending->id}/review", ['action' => 'approve']);
        $approve()->assertStatus(422)->assertJsonPath('code', 'campaign_limit_reached');
        $this->assertSame('pending_review', $pending->fresh()->status);

        // Jatah kembali setelah ada yang ditutup
        $this->postJson("/api/admin/campaigns/{$second->id}/review", ['action' => 'close'])->assertOk();
        $approve()->assertOk();

        // Lewat tenggat tidak dihitung, tetapi tidak bisa diperpanjang saat jatah penuh
        $third->update(['deadline_at' => now()->subDay()]);
        $this->makeCampaign($this->owner);
        $this->actingAsUser($this->owner);
        $this->putJson("/api/campaigns/{$third->id}", ['deadline_at' => now()->addDays(5)->toDateString()])
            ->assertStatus(422)->assertJsonPath('code', 'campaign_limit_reached');
    }
}
