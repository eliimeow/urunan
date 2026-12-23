<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Routing\Route as ApiRoute;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

/**
 * Teks serangan boleh sampai ke database hanya sebagai parameter, tidak pernah sebagai bagian perintah SQL.
 * Endpoint baca diambil dari daftar route, jadi yang baru ikut diperiksa tanpa mengubah test ini.
 */
class SqlInjectionTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    /** Penanda yang dicari di teks SQL. */
    private const MARKER = 'zqxinject';

    /** Semua parameter query string yang dibaca controller dan FormRequest. Tambahkan bila ada filter baru. */
    private const PARAMETERS = [
        'action', 'bank', 'category', 'category_id', 'days', 'featured', 'hidden', 'limit', 'page', 'period', 'q', 'role',
        'search', 'sort', 'state', 'status', 'suspension', 'tag', 'tier', 'type', 'university', 'user_id',
    ];

    /** @var string[] */
    private array $statements = [];
    private bool $boundAsParameter = false;
    private Campaign $campaign;
    private User $owner;

    protected function setUp(): void
    {
        parent::setUp();
        // Permintaan yang dibalas 429 tidak pernah sampai ke query, jadi tidak membuktikan apa-apa
        $this->withoutMiddleware(ThrottleRequests::class);
        $this->owner = $this->verifiedStudent();
        $this->campaign = $this->makeCampaign($this->owner);
        DB::listen(function ($query) {
            $this->statements[] = $query->sql;
            $this->boundAsParameter = $this->boundAsParameter || str_contains(json_encode($query->bindings) ?: '', self::MARKER);
        });
    }

    /** @return array<string, array{string}> */
    public static function payloads(): array
    {
        return [
            'kutip tunggal' => [self::MARKER . "' OR '1'='1"],
            'perintah kedua' => ["1'; DROP TABLE users; -- " . self::MARKER],
            'union' => ['0) UNION SELECT password FROM users -- ' . self::MARKER],
            'kutip ganda' => ['id" DESC; ' . self::MARKER],
            'garis miring terbalik' => ["\\' OR 1=1 -- " . self::MARKER],
            'karakter nol' => ["\0' OR 1=1 -- " . self::MARKER],
        ];
    }

    #[DataProvider('payloads')]
    public function test_read_endpoints_never_put_input_into_sql(string $payload): void
    {
        $routes = collect(Route::getRoutes()->getRoutes())->filter(fn (ApiRoute $route) => in_array('GET', $route->methods(), true)
            && str_starts_with($route->uri(), 'api/')
            // Diteruskan ke Google, tidak membaca database
            && !str_starts_with($route->uri(), 'api/auth/google'));
        $this->assertGreaterThan(50, $routes->count());

        foreach ([$this->makeUser('admin'), $this->owner] as $user) {
            $this->actingAsUser($user);
            foreach ($routes as $route) {
                $path = preg_replace_callback(
                    '/\{(\w+)\??\}/',
                    // Nomor kampanye yang benar, supaya filter di dalamnya ikut dijalankan
                    fn ($match) => $match[1] === 'campaign' ? $this->campaign->id : rawurlencode($payload),
                    $route->uri()
                );
                $this->assertSafe($path, []);
                foreach (self::PARAMETERS as $parameter) {
                    $this->assertSafe($path, [$parameter => $payload]);
                }
            }
        }
        $this->assertTrue($this->boundAsParameter, 'Serangannya tidak pernah sampai ke query.');
    }

    #[DataProvider('payloads')]
    public function test_login_cannot_be_bypassed(string $payload): void
    {
        foreach (['email' => $payload, 'password' => $payload] as $field => $value) {
            $input = [$field => $value] + ['email' => $this->owner->email, 'password' => 'salah'];
            $status = $this->postJson('/api/auth/login', $input)->status();
            $this->assertContains($status, [400, 401, 422]);
        }
        $this->assertSqlIsClean('login');
    }

    public function test_attack_text_is_stored_as_plain_text(): void
    {
        $title = "Kabar'); DROP TABLE campaign_updates; -- " . self::MARKER;
        $this->actingAsUser($this->owner);
        $this->postJson("/api/campaigns/{$this->campaign->id}/updates", ['title' => $title, 'content' => $title])->assertCreated();

        $this->assertSame($title, $this->campaign->updates()->value('title'));
        $this->assertSqlIsClean('kabar');
    }

    /** @param  array<string, string>  $query */
    private function assertSafe(string $path, array $query): void
    {
        $response = $this->get('/' . $path . ($query ? '?' . http_build_query($query) : ''), ['Accept' => 'application/json']);
        if ($response->baseResponse instanceof StreamedResponse) {
            // Query ekspor CSV baru dijalankan saat isinya dibaca
            $response->streamedContent();
        }
        $label = $path . ' ' . json_encode($query);
        $this->assertLessThan(500, $response->getStatusCode(), $label);
        $this->assertNotSame(429, $response->getStatusCode(), $label);
        $this->assertSqlIsClean($label);
    }

    private function assertSqlIsClean(string $label): void
    {
        foreach ($this->statements as $sql) {
            $this->assertStringNotContainsString(self::MARKER, $sql, $label);
        }
        $this->statements = array_slice($this->statements, -1);
    }
}
