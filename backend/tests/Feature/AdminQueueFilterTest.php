<?php

namespace Tests\Feature;

use App\Models\Report;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

/** Tab "Menunggu" dan "Riwayat" di admin: filter status boleh berisi beberapa nilai dipisah koma. */
class AdminQueueFilterTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    public function test_students_split_into_pending_queue_and_history(): void
    {
        $pending = $this->makeProfile($this->makeUser(), ['verification_status' => 'pending']);
        $approved = $this->makeProfile($this->makeUser('student'), ['verification_status' => 'approved']);
        $rejected = $this->makeProfile($this->makeUser(), ['verification_status' => 'rejected']);
        $this->actingAsRole('admin');

        $ids = fn (string $query) => array_column($this->getJson("/api/admin/students{$query}")->assertOk()->json('student_profiles'), 'id');

        $this->assertSame([$pending->id], $ids('?status=pending'));
        $this->assertEqualsCanonicalizing([$approved->id, $rejected->id], $ids('?status=approved,rejected'));
        $this->assertCount(3, $ids(''));
    }

    public function test_reports_split_into_open_queue_and_history(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        foreach (['open', 'investigating', 'resolved', 'dismissed'] as $status) {
            Report::create(['campaign_id' => $campaign->id, 'reason' => 'fraud', 'status' => $status]);
        }
        $this->actingAsRole('admin');

        $statuses = fn (string $query) => collect($this->getJson("/api/admin/reports{$query}")->assertOk()->json('reports'))->pluck('status')->sort()->values()->all();

        $this->assertSame(['investigating', 'open'], $statuses('?status=open,investigating'));
        $this->assertSame(['dismissed', 'resolved'], $statuses('?status=resolved,dismissed'));
        $this->assertCount(4, $statuses(''));
    }

    public function test_campaigns_and_disbursements_accept_multiple_statuses(): void
    {
        $owner = $this->verifiedStudent();
        $this->makeCampaign($owner, ['status' => 'pending_review', 'published_at' => null]);
        $this->makeCampaign($owner, ['status' => 'active']);
        $this->makeCampaign($owner, ['status' => 'rejected']);
        $this->makeCampaign($owner, ['status' => 'closed']);
        $this->actingAsRole('admin');

        $statuses = fn (string $query) => collect($this->getJson("/api/admin/campaigns{$query}")->assertOk()->json('campaigns'))->pluck('status')->sort()->values()->all();

        $this->assertSame(['pending_review'], $statuses('?status=pending_review'));
        $this->assertSame(['closed', 'rejected'], $statuses('?status=rejected,closed,completed,draft'));
        $this->getJson('/api/admin/disbursements?status=processed,failed')->assertOk()->assertJsonCount(0, 'disbursements');
    }
}
