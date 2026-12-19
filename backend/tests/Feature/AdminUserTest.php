<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    public function test_only_admin_can_manage_users(): void
    {
        $target = $this->makeUser();

        $this->getJson('/api/admin/users')->assertUnauthorized();

        $this->actingAsRole('donor');
        $this->getJson('/api/admin/users')->assertForbidden();
        $this->postJson('/api/admin/users', [])->assertForbidden();
        $this->putJson("/api/admin/users/{$target->id}", ['name' => 'X'])->assertForbidden();
        $this->deleteJson("/api/admin/users/{$target->id}")->assertForbidden();
    }

    public function test_list_filters_and_never_leaks_password(): void
    {
        $this->makeUser('donor', ['name' => 'Budi Santoso', 'email' => 'budi@example.com']);
        $this->makeUser('student', ['name' => 'Siti', 'email' => 'siti@example.com', 'is_active' => false]);
        $this->actingAsRole('admin');

        $all = $this->getJson('/api/admin/users')->assertOk()->assertJsonCount(3, 'users');
        $this->assertStringNotContainsString('password', json_encode($all->json()));
        $all->assertJsonStructure(['users' => [['id', 'name', 'email', 'role', 'is_active', 'campaigns_count', 'donations_count']], 'meta']);

        $this->getJson('/api/admin/users?q=BUDI')->assertJsonCount(1, 'users')->assertJsonPath('users.0.email', 'budi@example.com');
        $this->getJson('/api/admin/users?q=100%25')->assertJsonCount(0, 'users');
        $this->getJson('/api/admin/users?role=student')->assertJsonCount(1, 'users');
        $this->getJson('/api/admin/users?status=inactive')->assertJsonCount(1, 'users')->assertJsonPath('users.0.name', 'Siti');
        $this->getJson('/api/admin/users?role=hacker')->assertStatus(422);
    }

    public function test_create_user_hashes_password_and_audits(): void
    {
        $admin = $this->actingAsRole('admin');

        $this->postJson('/api/admin/users', ['name' => 'Baru', 'email' => 'baru@example.com', 'password' => 'rahasia123', 'role' => 'student'])
            ->assertCreated()->assertJsonPath('user.role', 'student')->assertJsonPath('user.is_active', true);

        $user = User::where('email', 'baru@example.com')->firstOrFail();
        $this->assertTrue(Hash::check('rahasia123', $user->password));
        $this->assertNotNull($user->email_verified_at);

        $log = AuditLog::where('action', 'user.created')->firstOrFail();
        $this->assertSame($admin->id, $log->user_id);
        $this->assertStringNotContainsString('rahasia123', json_encode($log->toArray()));

        $this->postJson('/api/admin/users', ['name' => 'Dobel', 'email' => 'baru@example.com', 'password' => 'rahasia123', 'role' => 'donor'])
            ->assertStatus(422)->assertJsonValidationErrors('email');
        $this->postJson('/api/admin/users', ['name' => 'Dobel', 'email' => 'BARU@Example.com', 'password' => 'rahasia123', 'role' => 'donor'])
            ->assertStatus(422)->assertJsonValidationErrors('email');
        $this->postJson('/api/admin/users', ['name' => 'X', 'email' => 'x@example.com', 'password' => 'pendek', 'role' => 'root'])
            ->assertStatus(422)->assertJsonValidationErrors(['name', 'password', 'role']);
    }

    public function test_update_user_changes_fields_and_revokes_tokens_when_deactivated_or_password_changed(): void
    {
        $this->actingAsRole('admin');
        $target = $this->makeUser('donor', ['email' => 'lama@example.com']);
        $target->createToken('web');

        // Email sendiri tidak dianggap duplikat; password kosong berarti tidak diubah
        $this->putJson("/api/admin/users/{$target->id}", ['name' => 'Nama Baru', 'email' => 'lama@example.com', 'password' => '', 'role' => 'student'])
            ->assertOk()->assertJsonPath('user.name', 'Nama Baru')->assertJsonPath('user.role', 'student');
        $this->assertSame(1, $target->tokens()->count());
        $this->assertTrue(Hash::check('password', $target->fresh()->password));

        $this->putJson("/api/admin/users/{$target->id}", ['password' => 'passwordbaru'])->assertOk();
        $this->assertSame(0, $target->tokens()->count());
        $this->assertTrue(Hash::check('passwordbaru', $target->fresh()->password));

        // Status aktif tidak bisa diubah lewat edit biasa; harus lewat suspend (dengan alasan)
        $this->putJson("/api/admin/users/{$target->id}", ['is_active' => false])->assertOk();
        $this->assertTrue($target->fresh()->is_active);

        $log = AuditLog::where('action', 'user.updated')->latest('id')->firstOrFail();
        $this->assertSame('student', $log->old_values['role']);

        $other = $this->makeUser('donor', ['email' => 'lain@example.com']);
        foreach ([$other->email, 'LAIN@Example.com'] as $taken) {
            $this->putJson("/api/admin/users/{$target->id}", ['email' => $taken])->assertStatus(422)->assertJsonValidationErrors('email');
        }
    }

    public function test_admin_cannot_lock_themselves_out(): void
    {
        $admin = $this->actingAsRole('admin');

        $this->putJson("/api/admin/users/{$admin->id}", ['role' => 'donor'])->assertStatus(422);
        $this->postJson("/api/admin/users/{$admin->id}/suspend", ['tag' => 'abuse', 'reason' => 'Mencoba suspend diri sendiri'])->assertStatus(422);
        $this->deleteJson("/api/admin/users/{$admin->id}")->assertStatus(422);
        $this->putJson("/api/admin/users/{$admin->id}", ['name' => 'Tetap Admin'])->assertOk();
        $this->assertTrue($admin->fresh()->isAdmin());
    }

    public function test_inactive_admin_can_be_deleted_and_other_admin_demoted(): void
    {
        $this->actingAsRole('admin');
        // Admin nonaktif tidak dihitung sebagai admin aktif sehingga boleh dihapus
        $inactive = $this->makeUser('admin', ['is_active' => false]);
        $this->deleteJson("/api/admin/users/{$inactive->id}")->assertOk();

        $second = $this->makeUser('admin');
        $this->putJson("/api/admin/users/{$second->id}", ['role' => 'donor'])->assertOk();
    }

    public function test_delete_is_soft_and_blocked_when_user_has_activity(): void
    {
        $this->actingAsRole('admin');
        $plain = $this->makeUser();
        $plain->createToken('web');
        $owner = $this->verifiedStudent();
        $this->makeCampaign($owner);

        $this->deleteJson("/api/admin/users/{$owner->id}")->assertStatus(409);
        $this->assertNotNull($owner->fresh());

        $this->deleteJson("/api/admin/users/{$plain->id}")->assertOk()->assertJsonPath('message', 'Pengguna berhasil dihapus.');
        $this->assertSoftDeleted('users', ['id' => $plain->id]);
        $this->assertSame(0, $plain->tokens()->count());
        $this->assertDatabaseHas('audit_logs', ['action' => 'user.deleted', 'auditable_id' => $plain->id]);
        $this->getJson('/api/admin/users')->assertJsonMissing(['email' => $plain->email]);
        $this->deleteJson('/api/admin/users/999999')->assertNotFound();
    }
}
