<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Campaign;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class AuditLogTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private User $budi;
    private User $sari;

    protected function setUp(): void
    {
        parent::setUp();
        $this->budi = $this->makeUser('admin', ['name' => 'Budi Admin', 'email' => 'budi@contoh.id']);
        $this->sari = $this->makeUser('admin', ['name' => '=Sari', 'email' => 'sari@contoh.id']);
        $this->log($this->budi, 'campaign.close', Campaign::class, 41);
        $this->log($this->sari, 'user.updated', User::class, 7, ['name' => 'Say "hai", é']);
        $this->log($this->sari, 'campaign.approve', Campaign::class, 7);
    }

    private function log(User $user, string $action, string $type, int $id, ?array $new = null): void
    {
        AuditLog::create([
            'user_id' => $user->id, 'action' => $action, 'auditable_type' => $type, 'auditable_id' => $id,
            'new_values' => $new, 'ip_address' => '10.0.0.5', 'created_at' => '2026-12-18 09:08:07',
        ]);
    }

    private function actions(array $query): array
    {
        return array_column($this->getJson('/api/admin/audit-logs?' . http_build_query($query))->assertOk()->json('audit_logs'), 'action');
    }

    /** @return array<int, array<int, string>> */
    private function export(array $query = []): array
    {
        $content = $this->get('/api/admin/audit-logs/export?' . http_build_query($query))->assertOk()->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $content);
        $stream = fopen('php://memory', 'w+');
        fwrite($stream, substr($content, 3));
        rewind($stream);
        $rows = [];
        while ($row = fgetcsv($stream, 0, ',', '"', '')) {
            $rows[] = $row;
        }

        return $rows;
    }

    public function test_search_and_filters(): void
    {
        $this->actingAsUser($this->budi);
        $this->assertSame(['campaign.approve', 'user.updated', 'campaign.close'], $this->actions([]));
        $this->assertSame(['campaign.approve', 'campaign.close'], $this->actions(['q' => 'CAMPAIGN']));
        $this->assertSame(['campaign.close'], $this->actions(['q' => 'budi@']));
        $this->assertSame(['campaign.close'], $this->actions(['q' => '#41']));
        $this->assertSame([], $this->actions(['q' => '%']));
        $this->assertSame(['user.updated'], $this->actions(['action' => 'user.updated']));
        $this->assertSame(['campaign.approve'], $this->actions(['type' => Campaign::class, 'user_id' => $this->sari->id]));
        $this->assertSame(['campaign.approve'], $this->actions(['q' => '7', 'type' => Campaign::class]));
        $this->getJson('/api/admin/audit-logs?user_id=abc')->assertStatus(422);
    }

    public function test_filter_options_include_deleted_admins(): void
    {
        $this->sari->delete();
        $this->actingAsUser($this->budi);
        $this->getJson('/api/admin/audit-logs/filters')->assertOk()
            ->assertJsonPath('actions', ['campaign.approve', 'campaign.close', 'user.updated'])
            ->assertJsonPath('types', [Campaign::class, User::class])
            ->assertJsonCount(2, 'users');
        $this->getJson('/api/admin/audit-logs')->assertJsonPath('audit_logs.0.user.name', '=Sari');
        $this->assertSame(['campaign.approve', 'user.updated'], $this->actions(['q' => 'sari']));
    }

    public function test_export_respects_filters_and_is_safe_for_spreadsheets(): void
    {
        $this->actingAsUser($this->budi);
        $this->assertCount(4, $this->export());

        $rows = $this->export(['action' => 'user.updated']);
        $this->assertCount(2, $rows);
        $row = array_combine($rows[0], $rows[1]);
        $this->assertSame('2026-12-18 09:08:07', $row['Waktu']);
        $this->assertSame("'=Sari", $row['Admin']);
        $this->assertSame('User', $row['Objek']);
        $this->assertSame(['name' => 'Say "hai", é'], json_decode($row['Data Baru'], true));
    }

    public function test_only_admin_can_access(): void
    {
        $this->actingAsRole('student');
        foreach (['', '/filters', '/export'] as $path) {
            $this->getJson("/api/admin/audit-logs{$path}")->assertForbidden();
        }
    }
}
