<?php

namespace Tests\Feature;

use App\Models\CampaignAppeal;
use App\Models\CampaignSuspension;
use App\Models\Disbursement;
use App\Models\Report;
use App\Models\SuspensionAppeal;
use App\Models\UserSuspension;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

/** Filter tambahan dan export CSV di daftar admin; export selalu mengikuti filter daftarnya. */
class AdminExportTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private const PATHS = ['users', 'students', 'campaigns', 'disbursements', 'reports', 'appeals', 'campaign-appeals'];

    /** @return array<int, array<string, string>>  Baris CSV dengan judul kolom sebagai kunci */
    private function export(string $path, array $query = []): array
    {
        $content = $this->get("/api/admin/{$path}/export?" . http_build_query($query))->assertOk()->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $content);
        $stream = fopen('php://memory', 'w+');
        fwrite($stream, substr($content, 3));
        rewind($stream);
        $header = fgetcsv($stream, 0, ',', '"', '');
        $rows = [];
        while ($row = fgetcsv($stream, 0, ',', '"', '')) {
            $rows[] = array_combine($header, $row);
        }

        return $rows;
    }

    /** Daftar dan export harus memuat ID yang sama. */
    private function assertIds(array $expected, string $path, string $key, array $query): void
    {
        $listed = array_column($this->getJson("/api/admin/{$path}?" . http_build_query($query))->assertOk()->json($key), 'id');
        $this->assertEqualsCanonicalizing($expected, $listed);
        $this->assertEqualsCanonicalizing($expected, array_map('intval', array_column($this->export($path, $query), 'ID')));
    }

    public function test_users(): void
    {
        $donor = $this->makeUser('donor', ['name' => '=HYPERLINK("x")', 'phone' => '+62811']);
        $this->makeUser('student');
        $this->actingAsRole('admin');

        $this->assertIds([$donor->id], 'users', 'users', ['role' => 'donor', 'status' => 'active']);
        $row = $this->export('users', ['role' => 'donor'])[0];
        $this->assertSame("'=HYPERLINK(\"x\")", $row['Nama']);
        $this->assertSame("'+62811", $row['Telepon']);
        $this->assertCount(3, $this->export('users'));
        $this->getJson('/api/admin/users/export?role=lain')->assertStatus(422);
    }

    public function test_students_by_university(): void
    {
        $a = $this->makeProfile($this->makeUser('student'), ['university' => 'Kampus A']);
        $this->makeProfile($this->makeUser('student'), ['university' => 'Kampus B']);
        $this->makeProfile($this->makeUser('student'), ['university' => 'Kampus A', 'verification_status' => 'pending']);
        $this->actingAsRole('admin');

        $this->assertIds([$a->id], 'students', 'student_profiles', ['status' => 'approved,rejected', 'university' => 'Kampus A']);
        $this->getJson('/api/admin/students/filters')->assertOk()->assertExactJson(['options' => ['Kampus A', 'Kampus B']]);
        $this->assertStringNotContainsString('1234567890', json_encode($this->export('students')));
    }

    public function test_campaigns_by_category(): void
    {
        $owner = $this->verifiedStudent();
        $this->makeCampaign($owner);
        $other = $this->makeCampaign($owner, ['category_id' => $this->makeCategory('lainnya')->id, 'is_featured' => true]);
        $this->actingAsRole('admin');

        $this->assertIds([$other->id], 'campaigns', 'campaigns', ['status' => 'active', 'category_id' => $other->category_id]);
        $row = $this->export('campaigns', ['category_id' => $other->category_id])[0];
        $this->assertSame(['Lainnya', 'Universitas Contoh', 'Ya'], [$row['Kategori'], $row['Universitas'], $row['Mendesak']]);
        $this->getJson('/api/admin/campaigns?category_id=abc')->assertStatus(422);
        $this->getJson('/api/admin/campaigns/export?category_id=abc')->assertStatus(422);
    }

    public function test_disbursements_by_bank_hide_account_number(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        [$bca] = array_map(fn (string $bank) => Disbursement::create([
            'campaign_id' => $campaign->id, 'amount' => 20000, 'bank_name' => $bank,
            'account_number' => '1234567890', 'account_holder' => 'Budi', 'status' => 'pending',
        ]), ['BCA', 'BNI']);
        $this->actingAsRole('admin');

        $this->assertIds([$bca->id], 'disbursements', 'disbursements', ['status' => 'pending', 'bank' => 'BCA']);
        $this->assertSame('******7890', $this->export('disbursements', ['bank' => 'BCA'])[0]['Nomor Rekening']);
        $this->getJson('/api/admin/disbursements/filters')->assertExactJson(['options' => ['BCA', 'BNI']]);
    }

    public function test_reports_by_reason(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        [$fraud] = array_map(
            fn (string $reason) => Report::create(['campaign_id' => $campaign->id, 'reason' => $reason, 'status' => 'open']),
            ['fraud', 'other']
        );
        $this->actingAsRole('admin');

        $this->assertIds([$fraud->id], 'reports', 'reports', ['status' => 'open', 'reason' => 'fraud']);
    }

    public function test_appeals_by_tag(): void
    {
        $admin = $this->actingAsRole('admin');
        $owner = $this->verifiedStudent();
        $appeal = ['user_id' => $owner->id, 'message' => 'Mohon ditinjau', 'status' => SuspensionAppeal::STATUS_PENDING];
        $suspension = ['suspended_by' => $admin->id, 'tag' => 'scam', 'reason' => 'Bukti'];

        $account = SuspensionAppeal::create($appeal + [
            'suspension_id' => UserSuspension::create($suspension + ['user_id' => $owner->id])->id,
        ]);
        $campaign = CampaignAppeal::create($appeal + [
            'suspension_id' => CampaignSuspension::create($suspension + ['campaign_id' => $this->makeCampaign($owner)->id])->id,
        ]);

        foreach (['appeals' => $account, 'campaign-appeals' => $campaign] as $path => $item) {
            $this->assertIds([$item->id], $path, 'appeals', ['status' => 'pending', 'tag' => 'scam']);
            $this->assertIds([], $path, 'appeals', ['tag' => 'spam']);
            $this->assertSame('Mohon ditinjau', $this->export($path)[0]['Pesan Banding']);
        }
    }

    public function test_search_combines_with_filters(): void
    {
        $admin = $this->actingAsRole('admin');
        $owner = $this->makeUser('student', ['name' => 'Rina Putri', 'email' => 'rina@contoh.id']);
        $profile = $this->makeProfile($owner, ['nim' => 'A11.2024', 'account_holder' => 'Rina']);
        $campaign = $this->makeCampaign($owner, ['title' => 'Biaya 100% Kuliah']);
        // Nama tetap: nama acak bisa kebetulan mengandung "rina"
        $otherOwner = $this->makeUser('student', ['name' => 'Dodi', 'email' => 'dodi@contoh.id']);
        $this->makeProfile($otherOwner);
        $other = $this->makeCampaign($otherOwner, ['title' => 'Obat Ibu']);
        $disbursement = Disbursement::create([
            'campaign_id' => $campaign->id, 'amount' => 20000, 'bank_name' => 'BCA',
            'account_number' => '1234567890', 'account_holder' => 'Rina', 'status' => 'pending',
        ]);
        $report = Report::create(['campaign_id' => $campaign->id, 'reason' => 'fraud', 'detail' => 'Foto palsu', 'status' => 'open']);
        $suspension = CampaignSuspension::create(['campaign_id' => $campaign->id, 'suspended_by' => $admin->id, 'tag' => 'scam', 'reason' => 'Bukti']);
        $appeal = CampaignAppeal::create(['suspension_id' => $suspension->id, 'user_id' => $owner->id, 'message' => 'Mohon', 'status' => 'pending']);
        $userSuspension = UserSuspension::create(['user_id' => $owner->id, 'suspended_by' => $admin->id, 'tag' => 'spam', 'reason' => 'Promosi']);
        $accountAppeal = SuspensionAppeal::create(['suspension_id' => $userSuspension->id, 'user_id' => $owner->id, 'message' => 'Maaf', 'status' => 'pending']);

        foreach (['RINA', 'a11.2024'] as $q) {
            $this->assertIds([$profile->id], 'students', 'student_profiles', ['q' => $q]);
        }
        foreach (['100%', 'rina@', "#{$campaign->id}"] as $q) {
            $this->assertIds([$campaign->id], 'campaigns', 'campaigns', ['q' => $q, 'status' => 'active']);
        }
        $this->assertIds([$campaign->id, $other->id], 'campaigns', 'campaigns', []);
        $this->assertIds([], 'campaigns', 'campaigns', ['q' => 'rina', 'status' => 'rejected']);
        $this->assertIds([$disbursement->id], 'disbursements', 'disbursements', ['q' => 'rina putri']);
        $this->assertIds([$report->id], 'reports', 'reports', ['q' => 'palsu']);
        $this->assertIds([$appeal->id], 'campaign-appeals', 'appeals', ['q' => 'kuliah']);
        $this->assertIds([$accountAppeal->id], 'appeals', 'appeals', ['q' => 'promosi', 'tag' => 'spam']);

        foreach (array_diff(self::PATHS, ['users']) as $path) {
            $this->getJson("/api/admin/{$path}?q=tidak-ada")->assertOk()->assertJsonPath('meta.total', 0);
            $this->getJson("/api/admin/{$path}?q=" . str_repeat('a', 101))->assertStatus(422);
        }
    }

    public function test_only_admin_can_export(): void
    {
        $this->actingAsRole('student');
        foreach (self::PATHS as $path) {
            $this->getJson("/api/admin/{$path}/export")->assertForbidden();
        }
    }
}
