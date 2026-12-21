<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\SuspensionAppeal;
use App\Models\User;
use App\Models\UserSuspension;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Laravel\Socialite\Contracts\User as GoogleUser;
use Laravel\Socialite\Facades\Socialite;
use Mockery;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class SuspensionTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private const SUSPEND = ['tag' => 'scam', 'reason' => 'Terbukti membuat kampanye palsu'];

    private function suspendedUser(array $extra = []): User
    {
        $user = $this->makeUser('donor', ['email' => 'korban@example.com']);
        UserSuspension::create(['user_id' => $user->id, 'suspended_by' => $this->makeUser('admin', ['name' => 'Admin Budi'])->id] + self::SUSPEND + $extra);
        $user->update(['is_active' => false]);

        return $user->fresh();
    }

    private function loginAsSuspended(User $user): string
    {
        $this->app['auth']->forgetGuards();

        return $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'password'])
            ->assertStatus(403)->assertJsonPath('code', 'account_suspended')->json('appeal_token');
    }

    private function asAppealToken(string $token): void
    {
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', "Bearer {$token}");
    }

    public function test_admin_suspends_user_with_tag_and_message(): void
    {
        $admin = $this->actingAsRole('admin');
        $target = $this->makeUser();
        $target->createToken('web');

        $this->postJson("/api/admin/users/{$target->id}/suspend", ['tag' => 'tidak-ada', 'reason' => ''])
            ->assertStatus(422)->assertJsonValidationErrors(['tag', 'reason']);

        $this->postJson("/api/admin/users/{$target->id}/suspend", self::SUSPEND)
            ->assertOk()->assertJsonPath('suspension.tag', 'scam')->assertJsonPath('suspension.admin.name', $admin->name);

        $this->assertFalse($target->fresh()->is_active);
        $this->assertSame(0, $target->tokens()->count());
        $log = AuditLog::where('action', 'user.suspended')->firstOrFail();
        $this->assertSame('scam', $log->new_values['tag']);

        $this->postJson("/api/admin/users/{$target->id}/suspend", self::SUSPEND)->assertStatus(409);

        // Daftar admin menampilkan alasan, tag, dan siapa adminnya
        $row = collect($this->getJson('/api/admin/users?status=inactive')->assertOk()->json('users'))->firstWhere('id', $target->id);
        $this->assertSame('scam', $row['active_suspension']['tag']);
        $this->assertSame($admin->name, $row['active_suspension']['admin']['name']);
    }

    public function test_only_admin_can_suspend_and_admin_cannot_suspend_self(): void
    {
        $target = $this->makeUser();
        $this->actingAsRole('donor');
        $this->postJson("/api/admin/users/{$target->id}/suspend", self::SUSPEND)->assertForbidden();

        $admin = $this->actingAsRole('admin');
        $this->postJson("/api/admin/users/{$admin->id}/suspend", self::SUSPEND)->assertStatus(422);
        $this->assertTrue($admin->fresh()->is_active);
    }

    public function test_suspended_login_returns_code_and_limited_appeal_token(): void
    {
        $user = $this->suspendedUser();
        $token = $this->loginAsSuspended($user);

        // Token banding tidak bisa dipakai untuk apa pun selain banding
        $this->asAppealToken($token);
        $this->getJson('/api/auth/me')->assertStatus(403)->assertJsonPath('code', 'account_suspended');
        $this->getJson('/api/admin/stats')->assertStatus(403);
        $this->getJson('/api/auth/suspension')->assertOk()
            ->assertJsonPath('suspension.tag', 'scam')
            ->assertJsonPath('suspension.reason', 'Terbukti membuat kampanye palsu')
            ->assertJsonPath('suspension.suspended_by', 'Admin Budi')
            ->assertJsonPath('suspension.is_permanent', false)
            ->assertJsonPath('can_appeal', true);
    }

    public function test_google_login_of_suspended_user_redirects_with_appeal_token(): void
    {
        $user = $this->suspendedUser();
        $google = Mockery::mock(GoogleUser::class);
        $google->shouldReceive('getId')->andReturn('g-1');
        $google->shouldReceive('getEmail')->andReturn($user->email);
        $google->shouldReceive('getName')->andReturn('X');
        $google->shouldReceive('getAvatar')->andReturn(null);
        $google->shouldReceive('getRaw')->andReturn(['email_verified' => true]);
        Socialite::shouldReceive('driver->stateless->user')->andReturn($google);

        $location = $this->withUnencryptedCookie('google_login_state', 'abc')->get('/api/auth/google/callback?state=abc')
            ->assertRedirect()->headers->get('Location');
        $this->assertStringContainsString('/auth/callback#suspended=1&token=', $location);
    }

    public function test_user_can_submit_and_withdraw_appeal(): void
    {
        $user = $this->suspendedUser();
        $this->asAppealToken($this->loginAsSuspended($user));

        $this->postJson('/api/auth/appeals', ['message' => 'pendek'])->assertStatus(422)->assertJsonValidationErrors('message');
        $this->postJson('/api/auth/appeals', ['message' => 'Saya tidak pernah membuat kampanye palsu itu.'])
            ->assertCreated()->assertJsonPath('can_appeal', false)->assertJsonPath('appeal_block', 'pending')
            ->assertJsonPath('appeals.0.status', 'pending');

        // Tidak bisa menumpuk banding saat yang lama masih menunggu
        $this->postJson('/api/auth/appeals', ['message' => 'Banding kedua yang seharusnya ditolak.'])
            ->assertStatus(403)->assertJsonPath('appeal_block', 'pending');

        $id = SuspensionAppeal::firstOrFail()->id;
        $this->deleteJson("/api/auth/appeals/{$id}")->assertOk()->assertJsonPath('can_appeal', true);
        $this->assertDatabaseCount('suspension_appeals', 0);
        $this->deleteJson("/api/auth/appeals/{$id}")->assertNotFound();
    }

    public function test_account_appeal_accepts_attachments(): void
    {
        $this->asAppealToken($this->loginAsSuspended($this->suspendedUser()));
        $this->post('/api/auth/appeals', [
            'message' => 'Mohon ditinjau, bukti terlampir.',
            'attachments' => [$this->fakeImage('ktm.png')],
        ], ['Accept' => 'application/json'])->assertCreated()->assertJsonPath('appeals.0.attachments.0.name', 'ktm.png');
        $appeal = SuspensionAppeal::firstOrFail();
        $this->getJson("/api/admin/appeals/{$appeal->id}/attachments/{$appeal->attachments[0]['id']}")->assertForbidden();

        $this->deleteJson("/api/auth/appeals/{$appeal->id}")->assertOk();
        $this->assertDatabaseCount('stored_files', 0);
    }

    public function test_active_user_cannot_use_appeal_endpoints(): void
    {
        $this->actingAsRole('donor');
        $this->getJson('/api/auth/suspension')->assertNotFound();
        $this->postJson('/api/auth/appeals', ['message' => 'Banding tanpa suspend sama sekali.'])->assertNotFound();
    }

    public function test_admin_approves_appeal_and_user_can_login_again(): void
    {
        $user = $this->suspendedUser();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->postJson('/api/auth/appeals', ['message' => 'Mohon ditinjau kembali, ini kesalahan.'])->assertCreated();
        $this->flushHeaders();

        $admin = $this->actingAsRole('admin');
        $appeal = SuspensionAppeal::firstOrFail();

        $list = $this->getJson('/api/admin/appeals')->assertOk()->json('appeals.0');
        $this->assertSame('korban@example.com', $list['user']['email']);
        $this->assertSame('scam', $list['suspension']['tag']);
        $this->assertSame(1, $this->getJson('/api/admin/stats')->json('pending_appeals'));

        $this->postJson("/api/admin/appeals/{$appeal->id}/review", ['action' => 'approve'])
            ->assertOk()->assertJsonPath('appeal.status', 'approved');

        $this->assertTrue($user->fresh()->is_active);
        $this->assertNotNull(UserSuspension::firstOrFail()->lifted_at);
        $this->assertSame(0, $user->tokens()->where('name', 'appeal')->count());
        $this->assertDatabaseHas('audit_logs', ['action' => 'appeal.approve', 'user_id' => $admin->id]);
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'password'])->assertOk()->assertJsonStructure(['token']);

        // Banding yang sudah diproses tidak bisa diproses lagi
        $this->postJson("/api/admin/appeals/{$appeal->id}/review", ['action' => 'reject', 'response' => 'terlambat'])->assertStatus(409);
    }

    public function test_reject_requires_reason_and_starts_one_week_cooldown(): void
    {
        $user = $this->suspendedUser();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->postJson('/api/auth/appeals', ['message' => 'Mohon ditinjau kembali, ini kesalahan.'])->assertCreated();
        $this->flushHeaders();

        $this->actingAsRole('admin');
        $appeal = SuspensionAppeal::firstOrFail();
        $this->postJson("/api/admin/appeals/{$appeal->id}/review", ['action' => 'reject'])->assertStatus(422)->assertJsonValidationErrors('response');
        $this->postJson("/api/admin/appeals/{$appeal->id}/review", ['action' => 'reject', 'response' => 'Bukti masih kuat.'])
            ->assertOk()->assertJsonPath('appeal.status', 'rejected');
        $this->assertFalse($user->fresh()->is_active);

        $this->app['auth']->forgetGuards();
        $this->asAppealToken($this->loginAsSuspended($user));
        $view = $this->getJson('/api/auth/suspension')->assertOk()
            ->assertJsonPath('can_appeal', false)->assertJsonPath('appeal_block', 'cooldown')
            ->assertJsonPath('appeals.0.admin_response', 'Bukti masih kuat.');
        $this->assertNotNull($view->json('appeal_available_at'));
        $this->postJson('/api/auth/appeals', ['message' => 'Mencoba banding lagi terlalu cepat.'])->assertStatus(403)->assertJsonPath('appeal_block', 'cooldown');

        // Tepat sebelum 7 hari masih ditolak, setelahnya boleh (token banding hanya berlaku 1 jam, jadi login ulang)
        $rejectedAt = SuspensionAppeal::firstOrFail()->reviewed_at;
        $this->travelTo($rejectedAt->copy()->addDays(7)->subMinute());
        $this->flushHeaders();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->postJson('/api/auth/appeals', ['message' => 'Masih terlalu cepat sedikit.'])->assertStatus(403);

        $this->travelTo($rejectedAt->copy()->addDays(7)->addMinute());
        $this->flushHeaders();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->postJson('/api/auth/appeals', ['message' => 'Sudah lewat seminggu, mohon ditinjau.'])->assertCreated();
        $this->assertDatabaseCount('suspension_appeals', 2);
    }

    public function test_cooldown_does_not_carry_over_to_a_new_suspension_after_approval(): void
    {
        $user = $this->suspendedUser();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->postJson('/api/auth/appeals', ['message' => 'Banding pertama saya, mohon ditinjau.'])->assertCreated();
        $this->flushHeaders();

        $admin = $this->actingAsRole('admin');
        $this->postJson('/api/admin/appeals/' . SuspensionAppeal::firstOrFail()->id . '/review', ['action' => 'reject', 'response' => 'Belum cukup bukti.'])->assertOk();

        // Setelah cooldown, banding kedua disetujui
        $this->travel(8)->days();
        $this->flushHeaders();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->postJson('/api/auth/appeals', ['message' => 'Banding kedua dengan bukti baru.'])->assertCreated();
        $this->flushHeaders();
        $this->actingAsUser($admin);
        $second = SuspensionAppeal::where('status', 'pending')->firstOrFail();
        $this->postJson("/api/admin/appeals/{$second->id}/review", ['action' => 'approve'])->assertOk();
        $this->assertTrue($user->fresh()->is_active);

        // Disuspend lagi: tidak ada sisa cooldown dari suspend sebelumnya, boleh langsung banding
        $this->postJson("/api/admin/users/{$user->id}/suspend", ['tag' => 'spam', 'reason' => 'Mengirim spam berulang kali'])->assertOk();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->getJson('/api/auth/suspension')->assertOk()
            ->assertJsonPath('can_appeal', true)->assertJsonPath('appeal_block', null)->assertJsonPath('appeals', []);
        $this->postJson('/api/auth/appeals', ['message' => 'Banding untuk suspend yang baru.'])->assertCreated();
    }

    public function test_permanent_suspension_blocks_further_appeals(): void
    {
        $user = $this->suspendedUser();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->postJson('/api/auth/appeals', ['message' => 'Mohon ditinjau kembali, ini kesalahan.'])->assertCreated();
        $this->flushHeaders();

        $this->actingAsRole('admin');
        $appeal = SuspensionAppeal::firstOrFail();
        $this->postJson("/api/admin/appeals/{$appeal->id}/review", ['action' => 'permanent'])->assertStatus(422);
        $this->postJson("/api/admin/appeals/{$appeal->id}/review", ['action' => 'permanent', 'response' => 'Pelanggaran berat.'])
            ->assertOk()->assertJsonPath('appeal.status', 'permanent');
        $this->assertTrue(UserSuspension::firstOrFail()->is_permanent);

        $this->app['auth']->forgetGuards();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->getJson('/api/auth/suspension')->assertOk()->assertJsonPath('can_appeal', false)->assertJsonPath('appeal_block', 'permanent');
        $this->postJson('/api/auth/appeals', ['message' => 'Tetap mencoba banding lagi setelah permanen.'])->assertStatus(403);
    }

    public function test_admin_can_suspend_permanently_up_front_and_unsuspend_directly(): void
    {
        $this->actingAsRole('admin');
        $target = $this->makeUser();

        $this->postJson("/api/admin/users/{$target->id}/suspend", self::SUSPEND + ['is_permanent' => true])->assertOk();
        $this->assertTrue(UserSuspension::firstOrFail()->is_permanent);

        $this->postJson("/api/admin/users/{$target->id}/unsuspend")->assertOk();
        $this->assertTrue($target->fresh()->is_active);
        $this->postJson("/api/admin/users/{$target->id}/unsuspend")->assertStatus(409);
        $this->assertDatabaseHas('audit_logs', ['action' => 'user.unsuspended', 'auditable_id' => $target->id]);

        // Setelah dipulihkan, boleh disuspend lagi dan riwayat lama tetap ada
        $this->postJson("/api/admin/users/{$target->id}/suspend", self::SUSPEND)->assertOk();
        $this->assertSame(2, UserSuspension::where('user_id', $target->id)->count());
    }

    public function test_unsuspend_resolves_pending_appeal(): void
    {
        $user = $this->suspendedUser();
        $this->asAppealToken($this->loginAsSuspended($user));
        $this->postJson('/api/auth/appeals', ['message' => 'Mohon ditinjau kembali, ini kesalahan.'])->assertCreated();
        $this->flushHeaders();

        $this->actingAsRole('admin');
        $this->postJson("/api/admin/users/{$user->id}/unsuspend")->assertOk();

        $this->assertSame('approved', SuspensionAppeal::firstOrFail()->status);
    }

    public function test_suspended_user_with_stale_normal_token_is_blocked_everywhere(): void
    {
        $user = $this->suspendedUser();
        Sanctum::actingAs($user);

        $this->getJson('/api/auth/me')->assertStatus(403)->assertJsonPath('code', 'account_suspended');
        $this->postJson('/api/auth/profile', ['name' => 'Masih mencoba'])->assertStatus(403);
    }
}
