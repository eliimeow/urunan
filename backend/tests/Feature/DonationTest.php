<?php

namespace Tests\Feature;

use App\Models\Donation;
use App\Models\MidtransNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\CreatesDomainData;
use Tests\Concerns\ReadsCsv;
use Tests\TestCase;

class DonationTest extends TestCase
{
    use CreatesDomainData, ReadsCsv, RefreshDatabase;

    public function test_donation_below_minimum_is_rejected(): void
    {
        Http::fake();
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $this->actingAsRole('donor');

        $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 4999])
            ->assertStatus(422)
            ->assertJsonPath('errors.amount.0', 'Minimal donasi Rp 5.000.');
        $this->assertSame(0, $campaign->donations()->count());

        // Tepat di batas minimum lolos validasi
        $response = $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 5000]);
        $this->assertNotSame(422, $response->status());
    }

    public function test_donate_creates_snap_transaction(): void
    {
        Http::fake(['*/snap/v1/transactions' => Http::response(['token' => 'snap-1', 'redirect_url' => 'https://pay.test/1'], 201)]);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->actingAsRole('donor');

        $orderId = $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000, 'is_anonymous' => true, 'message' => 'Semangat'])
            ->assertCreated()
            ->assertJsonPath('snap_token', 'snap-1')
            ->assertJsonPath('snap_redirect_url', 'https://pay.test/1')
            ->assertJsonPath('client_key', 'test-client-key')
            ->assertJsonPath('snap_js_url', 'https://app.sandbox.midtrans.com/snap/snap.js')
            ->assertJsonPath('donation.status', 'pending')
            ->assertJsonPath('donation.is_anonymous', true)
            ->json('donation.order_id');
        $this->assertMatchesRegularExpression('/^URN-\d{14}-[A-Z0-9]{6}$/', $orderId);
        $this->assertNotNull(Donation::firstOrFail()->expired_at);

        Http::assertSent(fn ($request) => $request->data() === [
            'transaction_details' => ['order_id' => $orderId, 'gross_amount' => 25000],
            'item_details' => [['id' => "CMP-{$campaign->id}", 'price' => 25000, 'quantity' => 1, 'name' => 'Bantu Biaya Obat']],
            'customer_details' => ['first_name' => $donor->name, 'email' => $donor->email, 'phone' => ''],
            'callbacks' => ['finish' => "http://frontend.test/donations/{$orderId}"],
        ] && $request->hasHeader('Authorization', 'Basic ' . base64_encode('test-server-key:')));
    }

    public function test_donate_marks_failed_when_midtrans_rejects(): void
    {
        Http::fake(['*' => Http::response(['error_messages' => ['Ditolak Midtrans']], 400)]);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $this->actingAsRole('donor');

        $response = $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000])->assertStatus(502);

        $donation = Donation::firstOrFail();
        $this->assertSame('failed', $donation->status);
        $response->assertExactJson(['message' => 'Ditolak Midtrans', 'order_id' => $donation->order_id]);
    }

    public function test_donate_guards(): void
    {
        $owner = $this->verifiedStudent();
        $active = $this->makeCampaign($owner);
        $draft = $this->makeCampaign($owner, ['status' => 'draft']);
        $late = $this->makeCampaign($owner, ['deadline_at' => now()->subDay()]);

        $this->postJson("/api/campaigns/{$active->id}/donate", ['amount' => 5000])->assertStatus(401);
        $this->actingAsRole('donor');
        $this->postJson("/api/campaigns/{$active->id}/donate", ['amount' => 999])->assertJsonValidationErrors('amount');
        // Status kampanye diperiksa lebih dulu daripada validasi input
        $this->postJson("/api/campaigns/{$draft->id}/donate", [])->assertStatus(422)
            ->assertExactJson(['message' => 'Kampanye ini sedang tidak aktif menerima donasi.']);
        $this->postJson("/api/campaigns/{$late->id}/donate", [])->assertStatus(422)
            ->assertExactJson(['message' => 'Batas waktu kampanye telah berakhir.']);
        $this->assertSame(0, Donation::count());
    }

    public function test_history_and_detail_access(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->makeUser();
        $donation = $this->makeDonation($campaign, $donor);
        $this->makeDonation($campaign, $this->makeUser());

        $this->actingAsUser($donor);
        $this->getJson('/api/my/donations')->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('per_page', 15)->assertJsonPath('data.0.campaign.slug', $campaign->slug);
        $this->getJson("/api/donations/{$donation->order_id}")->assertOk()
            ->assertJsonStructure(['donation' => ['campaign'], 'client_key', 'snap_js_url']);
        $this->getJson('/api/donations/TIDAK-ADA')->assertNotFound();

        $this->actingAsRole('donor');
        $this->getJson("/api/donations/{$donation->order_id}")->assertStatus(403)->assertJsonPath('message', 'Akses ditolak.');
        $this->actingAsRole('admin');
        $this->getJson("/api/donations/{$donation->order_id}")->assertOk();
    }

    public function test_history_filters_match_export(): void
    {
        $owner = $this->verifiedStudent();
        $obat = $this->makeCampaign($owner, ['title' => 'Biaya Obat']);
        $kos = $this->makeCampaign($owner, ['title' => 'Sewa Kos']);
        $donor = $this->makeUser();
        $paid = $this->makeDonation($obat, $donor, ['status' => 'paid', 'message' => '=SUM(1)']);
        $failed = $this->makeDonation($kos, $donor, ['status' => 'failed']);
        $expired = $this->makeDonation($obat, $donor, ['status' => 'expired']);
        $this->makeDonation($obat, $this->makeUser(), ['status' => 'paid']);

        $this->getJson('/api/my/donations/export')->assertUnauthorized();
        $this->actingAsUser($donor);
        $cases = [
            '' => [$expired->id, $failed->id, $paid->id],
            'status=paid' => [$paid->id],
            'status=failed,expired' => [$expired->id, $failed->id],
            'q=obat' => [$expired->id, $paid->id],
            'q=obat&status=paid' => [$paid->id],
            'q=' . $failed->order_id => [$failed->id],
            'q=%23' . $failed->id => [$failed->id],
        ];
        foreach ($cases as $query => $ids) {
            $this->assertSame($ids, array_column($this->getJson("/api/my/donations?{$query}")->assertOk()->json('data'), 'id'), $query);
            $this->assertSame($ids, array_map('intval', array_column($this->readCsv("/api/my/donations/export?{$query}"), 'ID')), $query);
        }
        $row = $this->readCsv('/api/my/donations/export?status=paid')[0];
        $this->assertSame(['Biaya Obat', '50000', 'Tidak', "'=SUM(1)"], [$row['Kampanye'], $row['Jumlah'], $row['Anonim'], $row['Pesan']]);
    }

    public function test_impact_counts_only_own_paid_donations(): void
    {
        $owner = $this->verifiedStudent();
        $first = $this->makeCampaign($owner);
        $second = $this->makeCampaign($owner);
        $donor = $this->makeUser();
        $other = $this->makeUser();
        $impact = fn (string $query = '') => $this->getJson("/api/my/donations/impact{$query}")->assertOk()->json('impact');

        $this->getJson('/api/my/donations/impact')->assertUnauthorized();
        $this->actingAsUser($donor);
        $this->assertSame(['total_donated' => 0, 'campaigns_count' => 0, 'donations_count' => 0], $impact());

        $this->makeDonation($first, $donor, ['status' => 'paid', 'amount' => 10000]);
        $this->makeDonation($first, $donor, ['status' => 'paid', 'amount' => 20000, 'is_anonymous' => true]);
        $this->makeDonation($first, $other, ['status' => 'paid', 'amount' => 999000]);
        foreach (['pending', 'failed', 'expired', 'cancelled', 'refunded'] as $status) {
            $this->makeDonation($second, $donor, ['status' => $status]);
        }
        $expected = ['total_donated' => 30000, 'campaigns_count' => 1, 'donations_count' => 2];
        $this->assertSame($expected, $impact());
        // Pengguna lain tidak bisa diintip lewat parameter
        $this->assertSame($expected, $impact("?user_id={$other->id}"));

        // Ikut berubah saat pembayaran baru berhasil, lalu saat direfund
        $new = $this->makeDonation($second, $donor);
        $this->notify($new->order_id, 'settlement')->assertOk();
        $this->assertSame(['total_donated' => 80000, 'campaigns_count' => 2, 'donations_count' => 3], $impact());
        $this->assertSame(3, $this->getJson('/api/my/donations?status=paid')->json('total'));
        $this->notify($new->order_id, 'refund')->assertOk();
        $this->assertSame($expected, $impact());
    }

    public function test_refresh_syncs_status_from_midtrans(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->actingAsRole('donor'));
        Http::fake(["*/v2/{$donation->order_id}/status" => Http::response(['transaction_status' => 'settlement', 'payment_type' => 'qris'])]);

        $this->getJson("/api/donations/{$donation->order_id}")->assertJsonPath('donation.status', 'pending');
        Http::assertNothingSent();

        $this->getJson("/api/donations/{$donation->order_id}?refresh=1")->assertOk()
            ->assertJsonPath('donation.status', 'paid')
            ->assertJsonPath('donation.payment_type', 'qris')
            ->assertJsonPath('donation.campaign.slug', $campaign->slug);
        $this->assertSame(50000, $campaign->fresh()->collected_amount);
    }

    public function test_webhook_updates_campaign_totals_once_and_refunds(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->makeUser());
        $totals = fn () => [$campaign->fresh()->collected_amount, $campaign->fresh()->donors_count];

        $this->notify($donation->order_id, 'settlement')->assertOk()->assertExactJson(['status' => 'ok']);
        $this->notify($donation->order_id, 'settlement')->assertOk();
        $this->assertSame([50000, 1], $totals());
        $this->assertNotNull($donation->fresh()->paid_at);
        $this->assertSame(2, MidtransNotification::whereNotNull('processed_at')->count());

        $this->notify($donation->order_id, 'refund')->assertOk();
        $this->assertSame('refunded', $donation->fresh()->status);
        $this->assertSame([0, 0], $totals());
    }

    /** @dataProvider statusProvider */
    public function test_webhook_status_mapping(string $midtrans, string $fraud, string $expected): void
    {
        $donation = $this->makeDonation($this->makeCampaign($this->verifiedStudent()), $this->makeUser());

        $this->notify($donation->order_id, $midtrans, ['fraud_status' => $fraud])->assertOk();

        $this->assertSame($expected, $donation->fresh()->status);
    }

    public function statusProvider(): array
    {
        return [
            ['capture', 'accept', 'paid'], ['capture', 'challenge', 'pending'], ['settlement', '', 'paid'],
            ['pending', '', 'pending'], ['deny', '', 'failed'], ['cancel', '', 'cancelled'],
            ['expire', '', 'expired'], ['partial_refund', '', 'refunded'], ['lainnya', '', 'pending'],
        ];
    }

    public function test_webhook_rejects_bad_signature_and_unknown_order(): void
    {
        $donation = $this->makeDonation($this->makeCampaign($this->verifiedStudent()), $this->makeUser());

        $this->notify($donation->order_id, 'settlement', ['signature_key' => 'palsu'])
            ->assertStatus(400)->assertExactJson(['message' => 'Invalid signature.']);
        $this->assertSame('pending', $donation->fresh()->status);
        $this->notify('TIDAK-ADA', 'settlement')->assertStatus(404)->assertExactJson(['message' => 'Order not found.']);
        $this->postJson('/api/midtrans/webhook', [])->assertStatus(400);

        $this->assertSame(3, MidtransNotification::count());
        $this->assertDatabaseHas('midtrans_notifications', ['order_id' => 'UNKNOWN', 'signature_valid' => false]);
        $this->assertSame(0, MidtransNotification::whereNotNull('processed_at')->count());
    }

    public function test_late_notifications_do_not_count_donation_twice(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->makeUser());

        foreach (['settlement', 'pending', 'expire', 'deny', 'settlement'] as $status) {
            $this->notify($donation->order_id, $status)->assertOk();
            $this->assertSame('paid', $donation->fresh()->status);
        }
        $this->assertSame([50000, 1], [$campaign->fresh()->collected_amount, $campaign->fresh()->donors_count]);
    }

    /** @dataProvider reversalProvider */
    public function test_reversed_donation_is_final(string $midtrans, string $expected): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->makeUser());

        foreach (['settlement', $midtrans, 'settlement', $midtrans] as $status) {
            $this->notify($donation->order_id, $status)->assertOk();
        }
        $this->assertSame($expected, $donation->fresh()->status);
        $this->assertSame([0, 0], [$campaign->fresh()->collected_amount, $campaign->fresh()->donors_count]);
    }

    public function reversalProvider(): array
    {
        return [['refund', 'refunded'], ['cancel', 'cancelled']];
    }

    public function test_failed_payment_can_still_be_paid_later(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->makeUser());

        $this->notify($donation->order_id, 'deny')->assertOk();
        $this->notify($donation->order_id, 'settlement')->assertOk();

        $this->assertSame('paid', $donation->fresh()->status);
        $this->assertSame(50000, $campaign->fresh()->collected_amount);
    }

    public function test_donation_regressed_by_old_bug_is_restored_without_recounting(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent(), ['collected_amount' => 50000, 'donors_count' => 1]);
        $donation = $this->makeDonation($campaign, $this->makeUser(), ['status' => 'pending', 'paid_at' => now()]);

        $this->notify($donation->order_id, 'settlement')->assertOk();

        $this->assertSame('paid', $donation->fresh()->status);
        $this->assertSame(50000, $campaign->fresh()->collected_amount);
    }

    private function notify(string $orderId, string $status, array $extra = []): TestResponse
    {
        return $this->postJson('/api/midtrans/webhook', $extra + [
            'order_id' => $orderId,
            'status_code' => '200',
            'gross_amount' => '50000.00',
            'transaction_status' => $status,
            'signature_key' => hash('sha512', "{$orderId}20050000.00test-server-key"),
        ]);
    }
}
