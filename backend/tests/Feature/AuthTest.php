<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as GoogleUser;
use Laravel\Socialite\Facades\Socialite;
use Mockery;
use RuntimeException;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    public function test_register_creates_donor_and_returns_usable_token(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'Siti', 'email' => 'siti@example.com', 'password' => 'password123', 'role' => 'admin',
        ])->assertCreated()
            ->assertJsonPath('user.role', 'donor')
            ->assertJsonPath('user.student_profile', null)
            ->assertJsonMissingPath('user.password');

        $this->withToken($response->json('token'))->getJson('/api/auth/me')
            ->assertOk()->assertJsonPath('user.email', 'siti@example.com');
    }

    public function test_register_rejects_duplicate_email(): void
    {
        $this->makeUser('donor', ['email' => 'a@example.com']);

        $this->postJson('/api/auth/register', ['name' => 'A', 'email' => 'a@example.com', 'password' => 'password123'])
            ->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_login_outcomes(): void
    {
        $this->makeUser('donor', ['email' => 'ok@example.com']);
        $this->makeUser('donor', ['email' => 'off@example.com', 'is_active' => false]);

        $this->postJson('/api/auth/login', ['email' => 'ok@example.com', 'password' => 'password'])
            ->assertOk()->assertJsonStructure(['token', 'user' => ['id', 'student_profile']]);
        $this->postJson('/api/auth/login', ['email' => 'ok@example.com', 'password' => 'salah'])
            ->assertStatus(401)->assertExactJson(['message' => 'Email atau password salah.']);
        $this->postJson('/api/auth/login', ['email' => 'off@example.com', 'password' => 'password'])
            ->assertStatus(403)->assertExactJson(['message' => 'Akun Anda dinonaktifkan.']);
    }

    public function test_update_profile_changes_name_and_avatar(): void
    {
        Storage::fake('public');
        $user = $this->actingAsRole('donor');

        $first = $this->post('/api/auth/profile', [
            'name' => 'Nama Baru',
            'avatar' => UploadedFile::fake()->create('a.png', 20, 'image/png'),
        ], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('user.name', 'Nama Baru');

        $path = $first->json('user.avatar');
        $this->assertStringStartsWith('/storage/avatars/', $path);
        Storage::disk('public')->assertExists(Str::after($path, '/storage/'));

        // Mengganti foto menghapus foto lama
        $second = $this->post('/api/auth/profile', [
            'name' => 'Nama Baru',
            'avatar' => UploadedFile::fake()->create('b.png', 20, 'image/png'),
        ], ['Accept' => 'application/json'])->assertOk();
        Storage::disk('public')->assertMissing(Str::after($path, '/storage/'));

        // Hapus foto
        $this->post('/api/auth/profile', ['name' => 'Nama Baru', 'remove_avatar' => 1], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('user.avatar', null);
        Storage::disk('public')->assertMissing(Str::after($second->json('user.avatar'), '/storage/'));
        $this->assertSame('Nama Baru', $user->fresh()->name);
    }

    public function test_update_profile_keeps_google_avatar_url_and_validates(): void
    {
        Storage::fake('public');
        $user = $this->actingAsUser($this->makeUser('donor', ['avatar' => 'https://lh3.example/p.jpg']));

        $this->postJson('/api/auth/profile', ['name' => 'Nama Baru'])
            ->assertOk()->assertJsonPath('user.avatar', 'https://lh3.example/p.jpg');

        $this->postJson('/api/auth/profile', ['name' => ''])
            ->assertStatus(422)->assertJsonValidationErrors('name');
        $this->post('/api/auth/profile', ['name' => 'Ok', 'avatar' => UploadedFile::fake()->create('x.pdf', 10)], ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonValidationErrors('avatar');
        $this->assertSame('Nama Baru', $user->fresh()->name);
    }

    public function test_update_profile_requires_login(): void
    {
        $this->postJson('/api/auth/profile', ['name' => 'X'])->assertUnauthorized();
    }

    public function test_logout_revokes_token(): void
    {
        $user = $this->makeUser();

        $this->withToken($user->createToken('web')->plainTextToken)->postJson('/api/auth/logout')
            ->assertOk()->assertExactJson(['message' => 'Berhasil keluar.']);

        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_google_callback_creates_user(): void
    {
        $this->fakeGoogleUser('g-1', 'baru@example.com');

        $location = $this->get('/api/auth/google/callback')->assertRedirect()->headers->get('Location');

        $this->assertStringStartsWith('http://frontend.test/auth/callback?token=', $location);
        $this->assertDatabaseHas('users', ['email' => 'baru@example.com', 'google_id' => 'g-1', 'role' => 'donor']);
    }

    public function test_google_callback_links_existing_user(): void
    {
        $user = $this->makeUser('student', ['email' => 'lama@example.com', 'name' => 'Nama Lama']);
        $this->fakeGoogleUser('g-2', 'lama@example.com');

        $this->get('/api/auth/google/callback')->assertRedirect();

        $user = $user->fresh();
        $this->assertSame(1, User::count());
        $this->assertSame(['g-2', 'Nama Lama', 'student'], [$user->google_id, $user->name, $user->role]);
    }

    public function test_google_callback_rejects_inactive_user(): void
    {
        $this->makeUser('donor', ['email' => 'off@example.com', 'is_active' => false]);
        $this->fakeGoogleUser('g-3', 'off@example.com');

        $this->get('/api/auth/google/callback')->assertRedirect('http://frontend.test/login?error=banned');
    }

    public function test_google_callback_requires_email(): void
    {
        $this->fakeGoogleUser('g-4', null);

        $this->get('/api/auth/google/callback')->assertRedirect('http://frontend.test/login?error=google');
    }

    public function test_google_callback_handles_provider_error(): void
    {
        Socialite::shouldReceive('driver->stateless->user')->andThrow(new RuntimeException('gagal'));

        $this->get('/api/auth/google/callback')->assertRedirect('http://frontend.test/login?error=google');
    }

    private function fakeGoogleUser(string $id, ?string $email): void
    {
        $googleUser = Mockery::mock(GoogleUser::class);
        $googleUser->shouldReceive('getId')->andReturn($id);
        $googleUser->shouldReceive('getEmail')->andReturn($email);
        $googleUser->shouldReceive('getName')->andReturn('Nama Google');
        $googleUser->shouldReceive('getAvatar')->andReturn('https://example.com/a.png');

        Socialite::shouldReceive('driver->stateless->user')->andReturn($googleUser);
    }
}
