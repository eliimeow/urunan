<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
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
            ->assertStatus(403)->assertJsonPath('code', 'account_suspended')->assertJsonStructure(['appeal_token']);
    }

    public function test_update_profile_stores_avatar_in_database_and_serves_it(): void
    {
        $user = $this->actingAsRole('donor');
        $headers = ['Accept' => 'application/json'];

        $first = $this->post('/api/auth/profile', ['name' => 'Nama Baru', 'avatar' => $this->fakeImage()], $headers)
            ->assertOk()->assertJsonPath('user.name', 'Nama Baru');
        $url = $first->json('user.avatar');
        $this->assertMatchesRegularExpression('#^/api/files/[0-9a-f-]{36}$#', $url);
        $this->assertDatabaseHas('stored_files', ['visibility' => 'public', 'directory' => 'avatars', 'mime_type' => 'image/png']);

        // Publik: dapat dibuka tanpa token, dengan ETag dan cache
        $this->app['auth']->forgetGuards();
        $served = $this->get($url)->assertOk();
        $this->assertSame($this->fakeImage()->get(), $served->getContent());
        $this->assertSame('image/png', $served->headers->get('Content-Type'));
        $this->get($url, ['If-None-Match' => $served->headers->get('ETag')])->assertStatus(304);

        // Mengganti foto menghapus foto lama
        $this->actingAsUser($user);
        $second = $this->post('/api/auth/profile', ['name' => 'Nama Baru', 'avatar' => $this->fakeImage()], $headers)->assertOk();
        $this->get($url)->assertNotFound();
        $this->get($second->json('user.avatar'))->assertOk();

        // Hapus foto
        $this->post('/api/auth/profile', ['name' => 'Nama Baru', 'remove_avatar' => 1], $headers)
            ->assertOk()->assertJsonPath('user.avatar', null);
        $this->get($second->json('user.avatar'))->assertNotFound();
        $this->assertDatabaseCount('stored_files', 0);
        $this->assertSame('Nama Baru', $user->fresh()->name);
    }

    public function test_update_profile_keeps_google_avatar_url_and_validates(): void
    {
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

    public function test_update_password_requires_current_password_and_ends_other_sessions(): void
    {
        $new = ['password' => 'password-baru', 'password_confirmation' => 'password-baru'];
        $this->putJson('/api/auth/password', $new)->assertUnauthorized();

        $user = $this->makeUser();
        $user->createToken('web');
        $this->withToken($user->createToken('web')->plainTextToken);

        $this->putJson('/api/auth/password', $new)->assertStatus(422)->assertJsonValidationErrors('current_password');
        $this->putJson('/api/auth/password', ['current_password' => 'salah'] + $new)
            ->assertStatus(422)->assertJsonPath('errors.current_password.0', 'Password saat ini salah.');
        $this->putJson('/api/auth/password', ['current_password' => 'password', 'password_confirmation' => 'lain'] + $new)
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $this->putJson('/api/auth/password', ['current_password' => 'password', 'password' => 'password', 'password_confirmation' => 'password'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $this->assertSame(2, $user->tokens()->count());

        $this->putJson('/api/auth/password', ['current_password' => 'password'] + $new)->assertOk();

        $this->assertSame(1, $user->tokens()->count());
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/auth/me')->assertOk();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'password'])->assertUnauthorized();
        $this->postJson('/api/auth/login', ['email' => $user->email, 'password' => 'password-baru'])->assertOk();
    }

    public function test_google_account_creates_first_password_without_current_password(): void
    {
        $this->fakeGoogleUser('g-pw', 'google@example.com');
        $this->returnFromGoogle()->assertRedirect();
        $user = User::where('email', 'google@example.com')->firstOrFail();
        $this->withToken($user->createToken('web')->plainTextToken);
        $new = ['password' => 'password-baru', 'password_confirmation' => 'password-baru'];

        $this->getJson('/api/auth/me')->assertJsonPath('user.has_password', false);
        $this->putJson('/api/auth/password', $new)->assertOk()->assertJsonPath('user.has_password', true);

        // Setelah punya password, penggantian berikutnya wajib menyertakan yang lama
        $this->app['auth']->forgetGuards();
        $this->putJson('/api/auth/password', $new)->assertStatus(422)->assertJsonValidationErrors('current_password');
    }

    public function test_google_callback_creates_user(): void
    {
        $this->fakeGoogleUser('g-1', 'baru@example.com');

        $location = $this->returnFromGoogle()->assertRedirect()->headers->get('Location');

        $this->assertStringStartsWith('http://frontend.test/auth/callback#token=', $location);
        $this->assertStringNotContainsString('password_reset', $location);
        $this->assertDatabaseHas('users', ['email' => 'baru@example.com', 'google_id' => 'g-1', 'role' => 'donor']);
    }

    public function test_long_google_names_fit_the_column(): void
    {
        $this->fakeGoogleUser('g-panjang', 'panjang@example.com', name: str_repeat('n', 150));

        $this->returnFromGoogle()->assertRedirect();
        $this->assertDatabaseHas('users', ['email' => 'panjang@example.com', 'name' => str_repeat('n', 120)]);
    }

    public function test_google_callback_links_existing_user(): void
    {
        $user = $this->makeUser('student', ['email' => 'lama@example.com', 'name' => 'Nama Lama']);
        $this->fakeGoogleUser('g-2', 'lama@example.com');

        $this->returnFromGoogle()->assertRedirect();

        $user = $user->fresh();
        $this->assertSame(1, User::count());
        $this->assertSame(['g-2', 'Nama Lama', 'student'], [$user->google_id, $user->name, $user->role]);
        // Emailnya sudah terverifikasi, jadi password lamanya tetap berlaku
        $this->postJson('/api/auth/login', ['email' => 'lama@example.com', 'password' => 'password'])->assertOk();
    }

    public function test_google_login_locks_out_whoever_registered_an_unverified_email(): void
    {
        $squatter = $this->postJson('/api/auth/register', ['name' => 'Penyusup', 'email' => 'korban@example.com', 'password' => 'password123'])->json('token');
        $this->fakeGoogleUser('g-korban', 'korban@example.com');

        $location = $this->returnFromGoogle()->assertRedirect()->headers->get('Location');

        $this->assertStringEndsWith('&password_reset=1', $location);
        $this->assertFalse(User::firstOrFail()->has_password);
        $this->postJson('/api/auth/login', ['email' => 'korban@example.com', 'password' => 'password123'])->assertUnauthorized();
        $this->withToken($squatter)->getJson('/api/auth/me')->assertUnauthorized();

        // Login Google berikutnya tidak mengutak-atik akunnya lagi
        $this->assertStringNotContainsString('password_reset', $this->returnFromGoogle()->headers->get('Location'));
    }

    public function test_google_id_wins_over_email(): void
    {
        $this->makeUser('donor', ['email' => 'baru@example.com']);
        $owner = $this->makeUser('donor', ['email' => 'lama@example.com', 'google_id' => 'g-tetap']);
        $this->fakeGoogleUser('g-tetap', 'baru@example.com');

        $this->returnFromGoogle()->assertRedirect();

        $this->assertSame(1, $owner->tokens()->count());
        $this->assertDatabaseCount('personal_access_tokens', 1);
    }

    public function test_google_login_must_start_in_the_same_browser(): void
    {
        $redirect = $this->get('/api/auth/google')->assertRedirect();
        $cookie = collect($redirect->headers->getCookies())->firstWhere(fn ($cookie) => $cookie->getName() === 'google_login_state');
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertStringContainsString("state={$cookie->getValue()}", $redirect->headers->get('Location'));

        $this->fakeGoogleUser('g-5', 'penyerang@example.com');
        foreach (['', '?state=abc', '?state[]=abc'] as $query) {
            $this->get("/api/auth/google/callback{$query}")->assertRedirect('http://frontend.test/login?error=google');
        }
        $this->withUnencryptedCookie('google_login_state', 'lain')->get('/api/auth/google/callback?state=abc')
            ->assertRedirect('http://frontend.test/login?error=google');
        $this->assertDatabaseCount('users', 0);
    }

    public function test_google_email_must_be_verified(): void
    {
        $this->makeUser('donor', ['email' => 'korban@example.com']);
        $this->fakeGoogleUser('g-6', 'korban@example.com', false);

        $this->returnFromGoogle()->assertRedirect('http://frontend.test/login?error=google');
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_login_attempts_are_limited_per_account(): void
    {
        $this->makeUser('donor', ['email' => 'ok@example.com']);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/auth/login', ['email' => 'ok@example.com', 'password' => 'salah'])->assertUnauthorized();
        }
        $blocked = $this->postJson('/api/auth/login', ['email' => 'OK@example.com', 'password' => 'password'])->assertStatus(429);
        $this->assertMatchesRegularExpression('/^Terlalu banyak permintaan. Coba lagi dalam \d+ detik.$/', $blocked->json('message'));

        // Orang lain di jaringan yang sama tetap bisa masuk
        $this->makeUser('donor', ['email' => 'lain@example.com']);
        $this->postJson('/api/auth/login', ['email' => 'lain@example.com', 'password' => 'password'])->assertOk();
    }

    public function test_token_expires_after_30_days_and_is_cleaned_up_on_next_login(): void
    {
        $user = $this->makeUser('donor', ['email' => 'ok@example.com']);
        $token = $user->createToken('web')->plainTextToken;

        $this->travel(29)->days();
        $this->withToken($token)->getJson('/api/auth/me')->assertOk()->assertJsonMissingPath('user.google_id');
        $this->app['auth']->forgetGuards();

        $this->travel(2)->days();
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->postJson('/api/auth/login', ['email' => 'ok@example.com', 'password' => 'password'])->assertOk();
        $this->assertSame(1, $user->tokens()->count());
    }

    public function test_google_callback_rejects_inactive_user(): void
    {
        $this->makeUser('donor', ['email' => 'off@example.com', 'is_active' => false]);
        $this->fakeGoogleUser('g-3', 'off@example.com');

        // Akun yang disuspend dikirim ke halaman banding dengan token khusus, bukan sesi penuh
        $location = $this->returnFromGoogle()->assertRedirect()->headers->get('Location');
        $this->assertStringStartsWith('http://frontend.test/auth/callback#suspended=1&token=', $location);
    }

    public function test_email_is_case_insensitive(): void
    {
        $user = $this->makeUser('donor', ['email' => 'siti@example.com']);

        $this->postJson('/api/auth/register', ['name' => 'A', 'email' => 'SITI@Example.com', 'password' => 'password123'])
            ->assertStatus(422)->assertJsonValidationErrors('email');
        $this->postJson('/api/auth/login', ['email' => 'Siti@Example.com', 'password' => 'password'])->assertOk();

        $this->fakeGoogleUser('g-siti', 'Siti@Example.com');
        $this->returnFromGoogle();
        $this->assertSame('g-siti', $user->fresh()->google_id);
        $this->assertDatabaseCount('users', 1);
    }

    public function test_google_callback_requires_email(): void
    {
        $this->fakeGoogleUser('g-4', null);

        $this->returnFromGoogle()->assertRedirect('http://frontend.test/login?error=google');
    }

    public function test_google_callback_handles_provider_error(): void
    {
        Socialite::shouldReceive('driver->stateless->user')->andThrow(new RuntimeException('gagal'));

        $this->returnFromGoogle()->assertRedirect('http://frontend.test/login?error=google');
    }

    /** Kembali dari halaman Google dengan state yang cocok dengan cookie browsernya. */
    private function returnFromGoogle(): TestResponse
    {
        return $this->withUnencryptedCookie('google_login_state', 'abc')->get('/api/auth/google/callback?state=abc');
    }

    private function fakeGoogleUser(string $id, ?string $email, bool $emailVerified = true, string $name = 'Nama Google'): void
    {
        $googleUser = Mockery::mock(GoogleUser::class);
        $googleUser->shouldReceive('getId')->andReturn($id);
        $googleUser->shouldReceive('getEmail')->andReturn($email);
        $googleUser->shouldReceive('getName')->andReturn($name);
        $googleUser->shouldReceive('getAvatar')->andReturn('https://example.com/a.png');
        $googleUser->shouldReceive('getRaw')->andReturn(['email_verified' => $emailVerified]);

        Socialite::shouldReceive('driver->stateless->user')->andReturn($googleUser);
    }
}
