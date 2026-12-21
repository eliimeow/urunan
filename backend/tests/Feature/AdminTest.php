<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Campaign;
use App\Models\Disbursement;
use App\Models\Report;
use App\Models\StudentProfile;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Services\Support\FileStorage;
use Illuminate\Http\UploadedFile;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class AdminTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    public function test_admin_routes_require_admin_role(): void
    {
        $paths = ['stats', 'students', 'campaigns', 'disbursements', 'reports', 'audit-logs'];

        $this->actingAsRole('student');
        foreach ($paths as $path) {
            $this->getJson("/api/admin/{$path}")->assertStatus(403);
        }

        $this->actingAsRole('admin');
        foreach ($paths as $path) {
            $this->getJson("/api/admin/{$path}")->assertOk();
        }
    }

    public function test_stats(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $this->makeProfile($this->makeUser(), ['verification_status' => 'pending']);
        $this->makeCampaign($campaign->user, ['status' => 'pending_review']);
        $this->makeDonation($campaign, $this->makeUser(), ['status' => 'paid']);
        $this->makeDisbursement($campaign);
        Report::create(['campaign_id' => $campaign->id, 'reason' => 'fraud', 'status' => 'investigating']);
        Report::create(['campaign_id' => $campaign->id, 'reason' => 'fraud', 'status' => 'resolved']);
        $this->actingAsRole('admin');

        $this->getJson('/api/admin/stats')->assertExactJson([
            'pending_students' => 1, 'pending_campaigns' => 1, 'active_campaigns' => 1,
            'pending_disbursements' => 1, 'open_reports' => 1, 'pending_appeals' => 0, 'pending_campaign_appeals' => 0, 'total_donations_paid' => 50000,
        ]);
    }

    public function test_review_student(): void
    {
        $donor = $this->makeUser();
        $profile = $this->makeProfile($donor, ['verification_status' => 'pending']);
        $admin = $this->actingAsRole('admin');
        $url = "/api/admin/students/{$profile->id}/review";

        $this->postJson($url, ['action' => 'reject'])->assertJsonValidationErrors('rejection_reason');
        $this->postJson($url, ['action' => 'reject', 'rejection_reason' => 'Buram'])->assertOk()
            ->assertJsonPath('message', 'Verifikasi mahasiswa ditolak.')
            ->assertJsonPath('student_profile.rejection_reason', 'Buram');
        $this->assertSame('donor', $donor->fresh()->role);

        $this->withHeader('User-Agent', 'TestAgent')->postJson($url, ['action' => 'approve'])->assertOk()
            ->assertJsonPath('message', 'Mahasiswa berhasil diverifikasi.')
            ->assertJsonPath('student_profile.user.role', 'student')
            ->assertJsonPath('student_profile.rejection_reason', null);

        $log = $this->assertAudit('student_profile.approved', StudentProfile::class, $profile->id, $admin->id,
            ['verification_status' => 'rejected'], ['verification_status' => 'approved', 'rejection_reason' => null]);
        $this->assertSame(['127.0.0.1', 'TestAgent'], [$log->ip_address, $log->user_agent]);
    }

    public function test_student_list_and_documents(): void
    {
        $ktm = app(FileStorage::class)->storePrivate($this->fakeImage(), 'student-kyc/1');
        $approved = $this->makeProfile($this->makeUser('student'), ['ktm_path' => $ktm]);
        $pending = $this->makeProfile($this->makeUser(), ['verification_status' => 'pending']);
        $this->actingAsRole('admin');

        $ids = array_column($this->getJson('/api/admin/students')->json('student_profiles'), 'id');
        $this->assertSame([$pending->id, $approved->id], $ids);
        $this->getJson('/api/admin/students?status=approved')->assertJsonCount(1, 'student_profiles');

        $base = "/api/admin/students/{$approved->id}/documents";
        $this->get("{$base}/ktm")->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->getJson("{$base}/selfie")->assertStatus(404)->assertExactJson(['message' => 'File tidak ditemukan.']);
        $this->getJson("{$base}/lain")->assertStatus(400)->assertExactJson(['message' => 'Tipe dokumen tidak valid.']);
    }

    public function test_review_campaign_actions(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent(), ['status' => 'pending_review', 'published_at' => null]);
        $admin = $this->actingAsRole('admin');
        $review = fn (array $data) => $this->postJson("/api/admin/campaigns/{$campaign->id}/review", $data);

        $review(['action' => 'hapus'])->assertJsonValidationErrors('action');
        $review(['action' => 'reject', 'rejection_reason' => 'Kurang data'])->assertOk()
            ->assertJsonPath('message', 'Status kampanye berhasil diperbarui.')
            ->assertJsonPath('campaign.status', 'rejected')
            ->assertJsonPath('campaign.rejection_reason', 'Kurang data');
        // Yang sudah ditolak baru bisa disetujui setelah diajukan ulang
        $review(['action' => 'approve'])->assertStatus(409);
        $campaign->fresh()->update(['status' => 'pending_review']);
        $review(['action' => 'approve'])->assertOk()
            ->assertJsonPath('campaign.status', 'active')
            ->assertJsonPath('campaign.rejection_reason', null)
            ->assertJsonPath('campaign.reviewed_by', $admin->id);
        $this->assertNotNull($campaign->fresh()->published_at);
        $review(['action' => 'toggle_featured'])->assertOk()->assertJsonPath('campaign.is_featured', true);
        $review(['action' => 'close'])->assertJsonValidationErrors('action');
        $review(['action' => 'complete'])->assertOk()->assertJsonPath('campaign.status', 'completed');
        $this->getJson("/api/campaigns/{$campaign->slug}")->assertOk();

        $this->assertAudit('campaign.complete', Campaign::class, $campaign->id, $admin->id,
            ['status' => 'active', 'is_featured' => true], ['status' => 'completed', 'is_featured' => true]);
        $this->assertSame(
            ['campaign.reject', 'campaign.approve', 'campaign.toggle_featured', 'campaign.complete'],
            AuditLog::orderBy('id')->pluck('action')->all()
        );
    }

    public function test_campaign_list_puts_pending_first(): void
    {
        $owner = $this->verifiedStudent();
        foreach (['closed', 'active', 'pending_review', 'draft'] as $status) {
            $this->makeCampaign($owner, ['status' => $status]);
        }
        $this->actingAsRole('admin');

        $statuses = array_column($this->getJson('/api/admin/campaigns')->json('campaigns'), 'status');
        $this->assertSame(['pending_review', 'active', 'draft', 'closed'], $statuses);
        $this->getJson('/api/admin/campaigns?status=draft')->assertJsonCount(1, 'campaigns')
            ->assertJsonStructure(['campaigns' => [['category', 'user' => ['student_profile'], 'documents']]]);
    }

    public function test_process_disbursement(): void
    {
        $disbursement = $this->makeDisbursement($this->makeCampaign($this->verifiedStudent()));
        $admin = $this->actingAsRole('admin');

        $item = $this->getJson('/api/admin/disbursements?status=pending')->assertOk()->json('disbursements.0');
        $this->assertSame([
            'id', 'campaign_id', 'campaign', 'amount', 'platform_fee', 'bank_name', 'account_number_masked',
            'account_holder', 'status', 'proof_path', 'note', 'processed_at', 'created_at',
        ], array_keys($item));
        $this->assertSame('******7890', $item['account_number_masked']);

        $proof = $this->post(
            "/api/admin/disbursements/{$disbursement->id}/process",
            ['status' => 'processed', 'proof' => $this->fakeImage()],
            ['Accept' => 'application/json']
        )->assertOk()
            ->assertJsonPath('message', 'Pencairan dana berhasil diproses.')
            ->assertJsonPath('disbursement.status', 'processed')
            ->assertJsonPath('disbursement.note', 'Awal')
            ->json('disbursement.proof_path');
        $this->assertStringStartsWith('/api/files/', $proof);
        $this->get($proof)->assertOk()->assertHeader('Content-Type', 'image/png');

        $this->assertAudit('disbursement.processed', Disbursement::class, $disbursement->id, $admin->id,
            ['status' => 'pending'], ['status' => 'processed', 'proof_path' => $proof]);
    }

    public function test_disbursement_proof_is_visible_to_owner_until_marked_failed(): void
    {
        $student = $this->verifiedStudent();
        $campaign = $this->makeCampaign($student);
        $url = "/api/admin/disbursements/{$this->makeDisbursement($campaign)->id}/process";
        $json = ['Accept' => 'application/json'];

        $this->actingAsRole('admin');
        $this->post($url, ['status' => 'processed', 'proof' => UploadedFile::fake()->create('bukti.pdf', 10, 'application/pdf')], $json)
            ->assertJsonValidationErrors('proof');
        $this->postJson($url, ['status' => 'processed'])->assertStatus(422)
            ->assertJsonPath('errors.proof.0', 'Unggah foto bukti pencairan terlebih dahulu.');
        $proof = $this->post($url, ['status' => 'processed', 'proof' => $this->fakeImage()], $json)
            ->assertOk()->json('disbursement.proof_path');

        $this->actingAsUser($student);
        $this->getJson('/api/my/disbursements?status=processed')->assertJsonPath('data.0.proof_path', $proof);
        $this->getJson("/api/my/campaigns/{$campaign->id}")->assertJsonPath('campaign.disbursements.0.proof_path', $proof);

        $this->actingAsRole('admin');
        $this->postJson($url, ['status' => 'failed'])->assertOk()->assertJsonPath('disbursement.proof_path', null);
    }

    public function test_handle_report(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $report = Report::create(['campaign_id' => $campaign->id, 'reason' => 'fraud', 'status' => 'open']);
        $admin = $this->actingAsRole('admin');
        $url = "/api/admin/reports/{$report->id}/handle";

        $this->postJson($url, ['status' => 'open'])->assertJsonValidationErrors('status');
        $this->postJson($url, ['status' => 'resolved'])->assertOk()
            ->assertJsonPath('message', 'Laporan berhasil diperbarui.')
            ->assertJsonPath('report.handled_by', $admin->id);
        $this->getJson('/api/admin/reports')->assertJsonPath('reports.0.campaign.slug', $campaign->slug);
        $this->getJson('/api/admin/audit-logs')->assertJsonPath('audit_logs.0.user.id', $admin->id);

        $this->assertAudit('report.resolved', Report::class, $report->id, $admin->id, ['status' => 'open'], ['status' => 'resolved']);
    }

    public function test_failed_disbursement_cannot_be_processed_beyond_balance(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent(), ['collected_amount' => 30000]);
        $failed = $this->makeDisbursement($campaign);
        $failed->update(['status' => 'failed']);
        $this->makeDisbursement($campaign);
        $this->actingAsRole('admin');

        $process = fn () => $this->post(
            "/api/admin/disbursements/{$failed->id}/process",
            ['status' => 'processed', 'proof' => $this->fakeImage()],
            ['Accept' => 'application/json']
        );
        $process()->assertStatus(422)->assertExactJson(['message' => 'Saldo tersedia untuk dicairkan hanya Rp 10.000']);
        $this->assertSame('failed', $failed->fresh()->status);

        $campaign->update(['collected_amount' => 40000]);
        $process()->assertOk();
    }

    public function test_admin_lists_are_paginated(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $admin = $this->actingAsRole('admin');
        for ($i = 0; $i < 20; $i++) {
            $this->makeCampaign($campaign->user);
            $this->makeProfile($this->makeUser());
        }
        for ($i = 0; $i < 21; $i++) {
            $this->makeDisbursement($campaign);
            Report::create(['campaign_id' => $campaign->id, 'reason' => 'fraud', 'status' => 'open']);
            AuditLog::create(['user_id' => $admin->id, 'action' => 'uji', 'auditable_type' => 'x', 'auditable_id' => 1, 'created_at' => now()]);
        }

        $lists = ['students' => 'student_profiles', 'campaigns' => 'campaigns', 'disbursements' => 'disbursements', 'reports' => 'reports', 'audit-logs' => 'audit_logs'];
        foreach ($lists as $path => $key) {
            $first = $this->getJson("/api/admin/{$path}")->assertOk()->assertJsonCount(20, $key)
                ->assertJsonPath('meta', ['current_page' => 1, 'last_page' => 2, 'per_page' => 20, 'total' => 21])->json($key);
            $second = $this->getJson("/api/admin/{$path}?page=2")->assertOk()->assertJsonCount(1, $key)->json($key);
            $this->assertCount(21, array_unique(array_column(array_merge($first, $second), 'id')));
        }
    }

    private function makeDisbursement(Campaign $campaign): Disbursement
    {
        return Disbursement::create([
            'campaign_id' => $campaign->id, 'amount' => 20000, 'bank_name' => 'BCA',
            'account_number' => '1234567890', 'account_holder' => 'Budi', 'status' => 'pending', 'note' => 'Awal',
        ]);
    }

    private function assertAudit(string $action, string $type, int $id, int $userId, array $old, array $new): AuditLog
    {
        $log = AuditLog::latest('id')->firstOrFail();
        $this->assertSame([$action, $type, $id, $userId], [$log->action, $log->auditable_type, (int) $log->auditable_id, $log->user_id]);
        $this->assertEquals($old, $log->old_values);
        $this->assertEquals($new, $log->new_values);

        return $log;
    }
}
