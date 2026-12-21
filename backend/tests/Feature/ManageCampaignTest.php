<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\CampaignDocument;
use App\Models\CampaignUpdate;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class ManageCampaignTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private User $owner;
    private Campaign $campaign;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-18 10:00:00');
        $this->owner = $this->verifiedStudent();
        $this->campaign = $this->makeCampaign($this->owner, ['collected_amount' => 300000]);
    }

    private function paid(User $donor, int $amount, string $at, bool $anonymous = false): void
    {
        $this->makeDonation($this->campaign, $donor, [
            'amount' => $amount, 'status' => 'paid', 'paid_at' => $at, 'is_anonymous' => $anonymous,
        ]);
    }

    private function stats(int $days): array
    {
        $this->actingAsUser($this->owner);

        return $this->getJson("/api/my/campaigns/{$this->campaign->id}/stats?days={$days}")->assertOk()->json();
    }

    public function test_stats_count_money_and_people_per_day(): void
    {
        $budi = $this->makeUser('donor', ['name' => 'Budi']);
        $sari = $this->makeUser('donor', ['name' => 'Sari']);
        $this->paid($budi, 10000, '2026-12-18 00:00:00');
        $this->paid($budi, 20000, '2026-12-18 09:00:00');
        $this->paid($budi, 90000, '2026-12-18 09:30:00', true);
        $this->paid($sari, 50000, '2026-12-17 23:59:59');
        $this->paid($sari, 5000, '2026-12-01 08:00:00');
        $this->makeDonation($this->campaign, $sari, ['amount' => 999000]);
        $this->makeDonation($this->makeCampaign($this->owner), $sari, ['status' => 'paid', 'paid_at' => now()]);

        $stats = $this->stats(7);
        $this->assertCount(7, $stats['series']);
        $this->assertSame(
            ['start' => '2026-12-18', 'end' => '2026-12-18', 'amount' => 120000, 'donations' => 3, 'donors' => 2, 'anonymous_amount' => 90000, 'anonymous_donors' => 1],
            $stats['series'][6]
        );
        $this->assertSame([50000, 1], [$stats['series'][5]['amount'], $stats['series'][5]['donors']]);
        $this->assertSame(0, $stats['series'][0]['amount']);
        $this->assertSame(['amount' => 170000, 'donors' => 3], $stats['current']);
        $this->assertSame(['amount' => 0, 'donors' => 0], $stats['previous']);
        $this->assertSame([5, 3], [$stats['donations_count'], $stats['donors_count']]);

        // Donasi anonim milik Budi tidak boleh ikut ke totalnya
        $this->assertSame([['Sari', 55000, 2], ['Budi', 30000, 2]], array_map(
            fn ($donor) => [$donor['name'], $donor['total'], $donor['donations']],
            $stats['top_donors']
        ));
    }

    public function test_stats_compare_with_previous_period(): void
    {
        $donor = $this->makeUser();
        $this->paid($donor, 10000, '2026-12-12 00:00:00');
        $this->paid($donor, 20000, '2026-12-11 23:59:59');
        $this->paid($donor, 30000, '2026-12-05 00:00:00', true);
        $this->paid($donor, 40000, '2026-12-04 23:59:59');

        $stats = $this->stats(7);
        $this->assertSame(['amount' => 10000, 'donors' => 1], $stats['current']);
        $this->assertSame(['amount' => 50000, 'donors' => 2], $stats['previous']);
        $this->assertCount(6, $this->stats(30)['series']);
    }

    public function test_long_range_is_grouped_by_week(): void
    {
        $donor = $this->makeUser();
        $this->paid($donor, 10000, '2026-12-12 08:00:00');
        $this->paid($donor, 10000, '2026-12-18 08:00:00');

        $series = $this->stats(91)['series'];
        $this->assertCount(13, $series);
        $this->assertSame(
            ['start' => '2026-12-12', 'end' => '2026-12-18', 'amount' => 20000, 'donations' => 2, 'donors' => 1, 'anonymous_amount' => 0, 'anonymous_donors' => 0],
            $series[12]
        );
        $this->getJson("/api/my/campaigns/{$this->campaign->id}/stats?days=5")->assertStatus(422);
    }

    public function test_detail_is_for_owner_and_admin_only(): void
    {
        $url = "/api/my/campaigns/{$this->campaign->id}";
        $this->actingAsUser($this->owner);
        $this->getJson($url)->assertOk()
            ->assertJsonPath('campaign.available_balance', 300000)
            ->assertJsonPath('campaign.suspension_view', null)
            ->assertJsonStructure(['campaign' => ['images', 'documents', 'updates', 'disbursements']]);

        $this->actingAsRole('admin');
        $this->getJson($url)->assertOk();

        $this->actingAsUser($this->verifiedStudent());
        $this->getJson($url)->assertForbidden();
        $this->getJson("{$url}/stats")->assertForbidden();
    }

    public function test_owner_edits_and_deletes_updates(): void
    {
        $this->actingAsUser($this->owner);
        $base = "/api/campaigns/{$this->campaign->id}/updates";
        $this->post($base, ['title' => 'Awal', 'content' => 'Isi', 'image' => $this->fakeImage()], ['Accept' => 'application/json'])->assertCreated();
        $update = CampaignUpdate::firstOrFail();

        $this->putJson("{$base}/{$update->id}", ['title' => ''])->assertStatus(422);
        $this->putJson("{$base}/{$update->id}", ['title' => 'Baru', 'content' => 'Isi baru'])->assertOk()
            ->assertJsonPath('update.title', 'Baru')->assertJsonPath('update.image', $update->image);

        // Kabar kampanye lain tidak bisa disentuh lewat kampanye sendiri
        $other = $this->makeCampaign($this->owner);
        $this->deleteJson("/api/campaigns/{$other->id}/updates/{$update->id}")->assertNotFound();
        $this->actingAsUser($this->verifiedStudent());
        $this->deleteJson("{$base}/{$update->id}")->assertForbidden();

        $this->actingAsUser($this->owner);
        $this->deleteJson("{$base}/{$update->id}")->assertOk();
        $this->assertSoftDeleted($update);
        $this->assertSame(0, StoredFile::count());
    }

    public function test_photos_and_updates_are_locked_while_suspended(): void
    {
        $this->campaign->update(['status' => 'suspended']);
        $base = "/api/campaigns/{$this->campaign->id}";
        $image = $this->campaign->images()->create(['path' => '/api/files/x']);
        $update = CampaignUpdate::create(['campaign_id' => $this->campaign->id, 'title' => 'Awal', 'content' => 'Isi']);
        $text = ['title' => 'Baru', 'content' => 'Isi baru'];
        $json = ['Accept' => 'application/json'];
        $attempts = fn () => [
            $this->post("{$base}/images", ['images' => [$this->fakeImage()]], $json),
            $this->deleteJson("{$base}/images/{$image->id}"),
            $this->postJson("{$base}/updates", $text),
            $this->putJson("{$base}/updates/{$update->id}", $text),
            $this->deleteJson("{$base}/updates/{$update->id}"),
        ];

        foreach ([$this->owner, $this->makeUser('admin')] as $user) {
            $this->actingAsUser($user);
            foreach ($attempts() as $response) {
                $response->assertForbidden()->assertJsonPath('message', 'Isi kampanye dikunci selama disuspend.');
            }
            // Isinya tetap bisa dilihat
            $this->getJson("/api/my/campaigns/{$this->campaign->id}")->assertOk()->assertJsonPath('campaign.updates.0.title', 'Awal');
        }
        $this->actingAsUser($this->verifiedStudent());
        $attempts()[1]->assertForbidden()->assertJsonPath('message', 'Akses ditolak.');

        $this->campaign->update(['status' => 'active']);
        $this->actingAsUser($this->owner);
        $this->putJson("{$base}/updates/{$update->id}", $text)->assertOk();
        $this->deleteJson("{$base}/images/{$image->id}")->assertOk();
    }

    public function test_documents_only_change_while_rejected_or_draft(): void
    {
        $this->actingAsUser($this->owner);
        $base = "/api/campaigns/{$this->campaign->id}/documents";
        $upload = fn () => $this->post($base, ['type' => 'receipt', 'file' => $this->fakeImage()], ['Accept' => 'application/json']);

        $this->campaign->update(['status' => 'rejected']);
        for ($i = 0; $i < CampaignDocument::MAX_PER_CAMPAIGN; $i++) {
            $upload()->assertCreated();
        }
        $upload()->assertStatus(422);
        $document = CampaignDocument::firstOrFail();

        foreach (['pending_review', 'active', 'completed', 'closed', 'suspended'] as $status) {
            $this->campaign->update(['status' => $status]);
            $upload()->assertForbidden();
            $this->deleteJson("{$base}/{$document->id}")->assertForbidden();
        }

        $this->campaign->update(['status' => 'rejected']);
        $this->actingAsUser($this->verifiedStudent());
        $this->deleteJson("{$base}/{$document->id}")->assertForbidden();

        $this->actingAsUser($this->owner);
        $this->deleteJson("{$base}/{$document->id}")->assertOk();
        $this->assertSame([4, 4], [CampaignDocument::count(), StoredFile::count()]);
    }
}
