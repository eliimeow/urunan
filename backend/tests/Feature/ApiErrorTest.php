<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

/** Permintaan yang salah bentuk harus dijawab dengan jelas, bukan error 500 atau detail internal. */
class ApiErrorTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private const NOT_FOUND = ['message' => 'Data tidak ditemukan.'];

    public function test_errors_are_json_without_accept_header(): void
    {
        $this->get('/api/auth/me')->assertUnauthorized()->assertExactJson(['message' => 'Unauthenticated.']);
        $this->post('/api/auth/login')->assertStatus(422)->assertJsonValidationErrors(['email', 'password']);
        $this->get('/api/tidak-ada')->assertNotFound()->assertExactJson(self::NOT_FOUND);
    }

    public function test_backend_root_redirects_to_site(): void
    {
        $this->get('/')->assertRedirect('http://frontend.test');
    }

    #[DataProvider('badIdProvider')]
    public function test_bad_ids_are_not_found(string $id): void
    {
        $this->getJson("/api/fundraisers/{$id}")->assertNotFound()->assertExactJson(self::NOT_FOUND);
        $this->getJson("/api/campaigns/{$id}/donations")->assertNotFound()->assertExactJson(self::NOT_FOUND);
        $this->actingAsRole('admin');
        $this->putJson("/api/admin/users/{$id}", [])->assertNotFound()->assertExactJson(self::NOT_FOUND);
    }

    public static function badIdProvider(): array
    {
        return ['tidak ada' => ['999999'], 'bukan angka' => ['abc'], 'melebihi bigint' => ['99999999999999999999']];
    }

    public function test_filters_ignore_values_that_are_not_text(): void
    {
        $this->makeCampaign($this->verifiedStudent());

        $this->getJson('/api/campaigns?search[]=x&category[]=y')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/leaderboard?period[]=month')->assertOk()->assertJsonPath('period', 'all');
        $this->actingAsRole('donor');
        $this->getJson('/api/my/donations?status[]=paid')->assertOk();
        $this->getJson('/api/my/donations?q[]=x')->assertStatus(422)->assertJsonValidationErrors('q');
    }

    public function test_text_that_is_not_utf8_is_rejected(): void
    {
        foreach (['/api/campaigns?search=%FF', '/api/campaigns?category=%FF'] as $url) {
            $this->getJson($url)->assertStatus(400)->assertExactJson(['message' => 'Permintaan berisi karakter yang tidak valid.']);
        }
        $this->getJson('/api/campaigns/%FF')->assertNotFound();
        $this->getJson('/api/campaigns?search=' . urlencode('é 😀'))->assertOk();
    }

    public function test_images_do_not_use_up_the_data_limit(): void
    {
        $this->getJson('/api/health')->assertHeader('X-RateLimit-Limit', 600)->assertHeader('X-RateLimit-Remaining', 599);
        $this->get('/api/files/00000000-0000-4000-8000-000000000000')->assertNotFound();
        $this->getJson('/api/health')->assertHeader('X-RateLimit-Remaining', 598);

        // Pengguna yang masuk punya jatah sendiri, juga di route publik
        $this->actingAsRole('donor');
        $this->getJson('/api/health')->assertHeader('X-RateLimit-Limit', 180)->assertHeader('X-RateLimit-Remaining', 179);
    }
}
