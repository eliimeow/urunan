<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\Donation;
use App\Models\User;
use App\Services\Donation\TierService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\Concerns\ReadsCsv;
use Tests\TestCase;

class TierTest extends TestCase
{
    use CreatesDomainData, ReadsCsv, RefreshDatabase;

    private const PUBLIC_PLACES = ['semua', 'bulan', 'donatur', 'teratas'];

    private User $owner;
    private User $budi;
    private Campaign $campaign;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = $this->verifiedStudent();
        $this->campaign = $this->makeCampaign($this->owner);
        $this->budi = $this->makeUser('donor', ['name' => 'Budi']);
    }

    /** Dibaca dari config, jadi test tetap berlaku saat nominalnya diubah. */
    private function min(string $key): int
    {
        return collect(config('tiers'))->firstWhere('key', $key)['min_amount'];
    }

    private function paid(int $amount, array $attributes = [], ?User $donor = null): Donation
    {
        return $this->makeDonation($this->campaign, $donor ?? $this->budi, $attributes + [
            'amount' => $amount, 'status' => 'paid', 'paid_at' => now(), 'message' => 'Semangat',
        ]);
    }

    /** @return array{0: string, 1: int} */
    private function myTier(): array
    {
        $this->actingAsUser($this->budi);
        $data = $this->getJson('/api/my/tier')->assertOk()->json();

        return [$data['tier']['key'], $data['total_donated']];
    }

    private function notify(Donation $donation, string $status): void
    {
        $this->postJson('/api/midtrans/webhook', [
            'order_id' => $donation->order_id,
            'status_code' => '200',
            'gross_amount' => '1.00',
            'transaction_status' => $status,
            'signature_key' => hash('sha512', "{$donation->order_id}2001.00test-server-key"),
        ])->assertOk();
    }

    /** @return array<string, string|null>  Tier Budi di tiap tempat publik */
    private function publicTiers(): array
    {
        $row = fn (?array $rows, string $name) => collect($rows)->firstWhere($name, 'Budi')['tier']['key'] ?? null;
        $this->actingAsUser($this->owner);

        return array_combine(self::PUBLIC_PLACES, [
            $row($this->getJson('/api/leaderboard')->json('leaderboard'), 'donor_name'),
            $row($this->getJson('/api/leaderboard?period=month')->json('leaderboard'), 'donor_name'),
            $row($this->getJson("/api/campaigns/{$this->campaign->id}/donations")->json('data'), 'donor_name'),
            $row($this->getJson("/api/my/campaigns/{$this->campaign->id}/stats?days=7")->json('top_donors'), 'name'),
        ]);
    }

    public function test_config_is_ordered_and_public(): void
    {
        $tiers = $this->getJson('/api/tiers')->assertOk()->assertJsonCount(8, 'tiers')->json('tiers');

        $this->assertSame(range(1, 8), array_column($tiers, 'level'));
        $amounts = array_column($tiers, 'min_amount');
        $sorted = array_unique($amounts);
        sort($sorted);
        $this->assertSame(0, $amounts[0]);
        $this->assertSame($sorted, $amounts);
        $this->assertSame(['Donatur Amatir', 'Filantropi'], [$tiers[0]['name'], $tiers[7]['name']]);
    }

    public function test_new_user_is_amatir_and_only_paid_donations_count(): void
    {
        $this->getJson('/api/my/tier')->assertUnauthorized();
        $this->assertSame(['amatir', 0], $this->myTier());

        foreach (['pending', 'failed', 'expired', 'cancelled', 'refunded'] as $status) {
            $this->makeDonation($this->campaign, $this->budi, ['status' => $status, 'amount' => $this->min('sultan')]);
        }
        $this->assertSame(['amatir', 0], $this->myTier());

        $this->paid($this->min('junior') - 1);
        $this->assertSame(['amatir', $this->min('junior') - 1], $this->myTier());
        $this->paid(1, ['is_anonymous' => true]);
        $this->assertSame(['junior', $this->min('junior')], $this->myTier());
    }

    public function test_every_threshold_and_progress(): void
    {
        foreach (config('tiers') as $tier) {
            $this->assertSame($tier['key'], app(TierService::class)->forTotal($tier['min_amount'])['key']);
        }

        $donation = $this->paid(intdiv($this->min('junior'), 2));
        $this->actingAsUser($this->budi);
        $this->getJson('/api/my/tier')->assertJsonPath('percent', 50)->assertJsonPath('next.key', 'junior');
        $donation->update(['amount' => $this->min('filantropi') * 2]);
        $this->getJson('/api/my/tier')
            ->assertJsonPath('tier.key', 'filantropi')->assertJsonPath('next', null)->assertJsonPath('percent', 100);
    }

    public function test_reached_at_is_the_payment_that_crossed_each_threshold(): void
    {
        // Dibuat tidak berurutan: yang menentukan waktu bayarnya, bukan urutan ID
        $second = $this->paid($this->min('ahli'), ['paid_at' => now()->subDays(2)->startOfSecond()]);
        $first = $this->paid($this->min('junior'), ['paid_at' => now()->subDays(9)->startOfSecond()]);
        $this->paid(1);
        $reachedAt = function (): array {
            $this->actingAsUser($this->budi);

            return array_column($this->getJson('/api/my/tier')->assertOk()->json('tiers'), 'reached_at', 'key');
        };

        $dates = $reachedAt();
        $this->assertSame($this->budi->fresh()->created_at->toJSON(), $dates['amatir']);
        $this->assertSame($first->paid_at->toJSON(), $dates['junior']);
        $this->assertSame($second->paid_at->toJSON(), $dates['senior']);
        $this->assertSame($second->paid_at->toJSON(), $dates['ahli']);
        $this->assertNull($dates['ternama']);

        $second->update(['status' => 'refunded']);
        $this->assertNull($reachedAt()['senior']);
    }

    public function test_tier_follows_payment_and_refund_without_double_counting(): void
    {
        $donation = $this->makeDonation($this->campaign, $this->budi, ['amount' => $this->min('senior')]);
        $this->assertSame(['amatir', 0], $this->myTier());

        $this->notify($donation, 'settlement');
        $this->notify($donation, 'settlement');
        $this->assertSame(['senior', $this->min('senior')], $this->myTier());

        $this->notify($donation, 'refund');
        $this->assertSame(['amatir', 0], $this->myTier());
    }

    public function test_tier_change_is_reported_only_for_the_donation_that_caused_it(): void
    {
        $first = $this->paid($this->min('junior') - 1, ['paid_at' => now()->subDays(2)]);
        $second = $this->paid($this->min('senior'), ['paid_at' => now()->subDay()]);
        $third = $this->paid(1);
        $pending = $this->makeDonation($this->campaign, $this->budi, ['amount' => $this->min('sultan')]);

        $this->actingAsUser($this->budi);
        foreach ([$first, $third, $pending] as $donation) {
            $this->getJson("/api/donations/{$donation->order_id}")->assertOk()->assertJsonPath('tier_change', null);
        }
        $this->getJson("/api/donations/{$second->order_id}")
            ->assertJsonPath('tier_change.from.key', 'amatir')->assertJsonPath('tier_change.to.key', 'senior');

        $this->actingAsRole('admin');
        $this->getJson("/api/donations/{$second->order_id}")->assertOk()->assertJsonPath('tier_change', null);
    }

    public function test_hide_tier_is_saved_and_only_affects_public_places(): void
    {
        $this->paid($this->min('senior'));
        // Donasi lama membuat tier lebih tinggi daripada total bulan ini
        $this->paid($this->min('ahli'), ['paid_at' => now()->subMonths(2)]);
        $this->assertSame(array_fill_keys(self::PUBLIC_PLACES, 'ahli'), $this->publicTiers());

        $this->actingAsUser($this->budi);
        $this->getJson('/api/auth/me')->assertJsonPath('user.hide_tier', false);
        $this->putJson('/api/auth/settings', ['hide_tier' => true])->assertOk()
            ->assertJsonPath('user.hide_tier', true)->assertJsonPath('user.hide_name', false);
        $this->assertTrue($this->budi->fresh()->hide_tier);
        $this->assertSame(array_fill_keys(self::PUBLIC_PLACES, null), $this->publicTiers());

        $this->assertSame('ahli', $this->myTier()[0]);
        $this->actingAsRole('admin');
        $this->getJson('/api/admin/users?q=budi')->assertJsonPath('users.0.tier.key', 'ahli');

        $this->actingAsUser($this->budi);
        $this->putJson('/api/auth/settings', ['hide_tier' => false])->assertOk();
        $this->assertSame('ahli', $this->publicTiers()['semua']);
    }

    public function test_hidden_names_never_carry_a_tier(): void
    {
        $this->paid($this->min('senior'), ['is_anonymous' => true]);
        $this->paid($this->min('junior'));
        $url = "/api/campaigns/{$this->campaign->id}/donations";

        $donations = collect($this->getJson($url)->json('data'));
        $this->assertNull($donations->firstWhere('is_anonymous', true)['tier']);
        $this->assertSame('senior', $donations->firstWhere('is_anonymous', false)['tier']['key']);

        $this->budi->update(['hide_name' => true]);
        $this->assertSame([null, null], array_column($this->getJson($url)->json('data'), 'tier'));
        $this->assertSame([null], array_column($this->getJson('/api/leaderboard')->json('leaderboard'), 'tier'));
    }

    public function test_public_profile_shows_tier_unless_hidden(): void
    {
        $url = "/api/fundraisers/{$this->owner->id}";
        $this->getJson($url)->assertOk()->assertJsonPath('fundraiser.tier.key', 'amatir');
        $this->owner->update(['hide_tier' => true]);
        $this->getJson($url)->assertOk()->assertJsonPath('fundraiser.tier', null);
    }

    public function test_home_and_marquee_never_contain_tier(): void
    {
        $this->paid($this->min('senior'));

        $home = $this->getJson('/api/home')->assertOk()->assertJsonPath('marquee.donations.0.donor_name', 'Budi');
        $this->assertStringNotContainsString('"tier"', $home->getContent());
    }

    public function test_admin_filters_users_by_tier_together_with_other_filters(): void
    {
        $this->paid($this->min('junior'));
        $this->paid($this->min('senior') - 1, [], $this->makeUser('donor', ['name' => 'Sari']));
        $tono = $this->makeUser('donor', ['name' => 'Tono']);
        $this->paid($this->min('filantropi'), [], $tono);
        $this->makeDonation($this->campaign, $tono, ['amount' => 7000]);
        $this->actingAsRole('admin');

        // Daftar dan CSV harus berisi orang yang sama
        $names = function (string $query): array {
            $names = array_column($this->getJson("/api/admin/users?{$query}")->assertOk()->json('users'), 'name');
            $this->assertEqualsCanonicalizing($names, array_column($this->readCsv("/api/admin/users/export?{$query}"), 'Nama'), $query);
            sort($names);

            return $names;
        };
        $this->assertSame(['Budi', 'Sari'], $names('tier=junior'));
        $this->assertSame(['Sari'], $names('tier=junior&q=sar&role=donor&status=active'));
        $this->assertSame([], $names('tier=junior&role=student'));
        $this->assertSame(['Tono'], $names('tier=filantropi'));
        $this->assertCount(2, $names('tier=amatir'));
        $this->assertCount(5, $names('tier='));

        $this->getJson('/api/admin/users?q=tono')->assertJsonPath('users.0.total_donated', $this->min('filantropi'));
        $this->assertSame('Filantropi', $this->readCsv('/api/admin/users/export?q=tono')[0]['Tier']);
        $this->getJson('/api/admin/users?tier=dewa')->assertStatus(422);

        $this->actingAsUser($this->budi);
        $this->getJson('/api/admin/users?tier=junior')->assertForbidden();
    }
}
