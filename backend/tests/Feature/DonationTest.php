<?php

namespace Tests\Feature;

use App\Models\Donation;
use App\Models\MidtransNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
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

        $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 4999, 'payment_method' => 'qris'])
            ->assertStatus(422)
            ->assertJsonPath('errors.amount.0', 'Minimal donasi Rp 5.000.');
        $this->assertSame(0, $campaign->donations()->count());

        // Tepat di batas minimum lolos validasi
        $response = $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 5000, 'payment_method' => 'qris']);
        $this->assertNotSame(422, $response->status());
    }

    public function test_donate_charges_and_returns_payment_code(): void
    {
        Http::fake(['*/v2/charge' => Http::response(['status_code' => '201', 'transaction_status' => 'pending', 'transaction_id' => 'trx-1', 'payment_type' => 'echannel', 'bill_key' => '642171', 'biller_code' => '70012'])]);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->actingAsRole('donor');

        $orderId = $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000, 'payment_method' => 'mandiri', 'is_anonymous' => true, 'message' => 'Semangat'])
            ->assertCreated()
            ->assertJsonPath('donation.payment_instruction', ['method' => 'mandiri', 'code' => '642171', 'biller_code' => '70012', 'qr_url' => null])
            ->assertJsonPath('donation.snap_redirect_url', null)
            ->assertJsonPath('donation.status', 'pending')
            ->assertJsonPath('donation.is_anonymous', true)
            ->json('donation.order_id');
        $this->assertMatchesRegularExpression('/^URN-\d{14}-[A-Z0-9]{6}$/', $orderId);
        $this->assertNotNull(Donation::firstOrFail()->expired_at);

        Http::assertSent(fn ($request) => $request->data() === [
            'payment_type' => 'echannel',
            'echannel' => ['bill_info1' => 'Pembayaran:', 'bill_info2' => 'Donasi Urunan'],
            'transaction_details' => ['order_id' => $orderId, 'gross_amount' => 25000],
            'item_details' => [['id' => "CMP-{$campaign->id}", 'price' => 25000, 'quantity' => 1, 'name' => 'Bantu Biaya Obat']],
            'customer_details' => ['first_name' => $donor->name, 'email' => $donor->email, 'phone' => ''],
            'custom_expiry' => ['expiry_duration' => 24, 'unit' => 'hour'],
        ] && $request->hasHeader('Authorization', 'Basic ' . base64_encode('test-server-key:')));
    }

    public function test_isaku_is_charged_as_indomaret_but_keeps_its_name(): void
    {
        Http::fake(['*/v2/charge' => Http::response(['status_code' => '201', 'transaction_status' => 'pending', 'payment_type' => 'cstore', 'store' => 'indomaret', 'payment_code' => '789'])]);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $this->actingAsRole('donor');

        $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000, 'payment_method' => 'isaku'])
            ->assertCreated()
            ->assertJsonPath('donation.payment_instruction', ['method' => 'isaku', 'code' => '789', 'biller_code' => null, 'qr_url' => null]);
        Http::assertSent(fn ($request) => $request['cstore']['store'] === 'indomaret');
    }

    public function test_ewallet_without_core_api_is_paid_on_midtrans_page(): void
    {
        Http::fake(['*/snap/v1/transactions' => Http::response(['token' => 'snap-1', 'redirect_url' => 'https://pay.test/1'], 201)]);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $this->actingAsRole('donor');

        $orderId = $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000, 'payment_method' => 'dana'])
            ->assertCreated()
            ->assertJsonPath('donation.snap_redirect_url', 'https://pay.test/1')
            ->assertJsonPath('donation.payment_instruction.method', 'dana')
            ->json('donation.order_id');

        Http::assertSent(fn ($request) => $request['enabled_payments'] === ['dana']
            && $request['callbacks'] === ['finish' => "http://frontend.test/donations/{$orderId}"]);
    }

    public function test_snap_bank_shows_its_own_va_or_falls_back_to_midtrans_page(): void
    {
        $chargeStatus = 200;
        Http::fake([
            '*/snap/v1/transactions' => Http::response(['token' => 'snap-1', 'redirect_url' => 'https://pay.test/1'], 201),
            '*/snap/v2/transactions/snap-1/charge' => function () use (&$chargeStatus) {
                return Http::response([], $chargeStatus);
            },
            '*/v2/*' => Http::response(['status_code' => '404']),
            '*/transactions/snap-1/status' => Http::response(['transaction_status' => 'pending', 'payment_type' => 'bank_transfer', 'va_numbers' => [['bank' => 'saqu', 'va_number' => '2200']]]),
        ]);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donate = fn () => $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000, 'payment_method' => 'saqu'])->assertCreated();

        $this->actingAsRole('donor');
        $donate()->assertJsonPath('donation.payment_instruction.method', 'saqu')->assertJsonPath('donation.payment_instruction.code', '2200');
        Http::assertSent(fn ($request) => str_ends_with($request->url(), '/charge') && $request['payment_type'] === 'saqu_va');

        // Nomornya menyusul begitu diketahui, misalnya setelah donatur membuka halaman Midtrans
        $chargeStatus = 500;
        $this->actingAsRole('donor');
        $orderId = $donate()->assertJsonPath('donation.payment_instruction.code', null)
            ->assertJsonPath('donation.snap_redirect_url', 'https://pay.test/1')->json('donation.order_id');
        $this->getJson("/api/donations/{$orderId}?refresh=1")->assertJsonPath('donation.payment_instruction.code', '2200');
    }

    #[DataProvider('instructionProvider')]
    public function test_payment_instruction_per_method(array $payload, ?array $expected): void
    {
        $donation = $this->makeDonation($this->makeCampaign($this->verifiedStudent()), $this->actingAsRole('donor'));
        Http::fake(['*/status' => Http::response(['transaction_status' => 'pending'] + $payload)]);

        $this->getJson("/api/donations/{$donation->order_id}?refresh=1")->assertOk()->assertJsonPath('donation.payment_instruction', $expected);
    }

    public static function instructionProvider(): array
    {
        $result = fn ($method, $code, $qr = null) => ['method' => $method, 'code' => $code, 'biller_code' => null, 'qr_url' => $qr];

        return [
            [['payment_type' => 'bank_transfer', 'va_numbers' => [['bank' => 'bca', 'va_number' => '123']]], $result('bca', '123')],
            [['payment_type' => 'bank_transfer', 'permata_va_number' => '456'], $result('permata', '456')],
            [['payment_type' => 'cstore', 'store' => 'indomaret', 'payment_code' => '789'], $result('indomaret', '789')],
            [['payment_type' => 'qris', 'actions' => [['name' => 'generate-qr-code', 'url' => 'https://qr.test/1']]], $result('qris', null, 'https://qr.test/1')],
            [['payment_type' => 'qris'], null],
            [['payment_type' => 'gopay'], null],
        ];
    }

    public function test_later_notification_keeps_qr(): void
    {
        $instruction = ['method' => 'qris', 'code' => null, 'biller_code' => null, 'qr_url' => 'https://qr.test/1'];
        $donation = $this->makeDonation($this->makeCampaign($this->verifiedStudent()), $this->makeUser(), ['payment_instruction' => $instruction]);

        $this->notify($donation->order_id, 'pending', ['payment_type' => 'qris'])->assertOk();

        $this->assertEquals($instruction, $donation->fresh()->payment_instruction);
    }

    public function test_donate_marks_failed_when_midtrans_rejects(): void
    {
        Http::fake(['*' => Http::response(['status_code' => '400', 'status_message' => 'Ditolak', 'validation_messages' => ['Ditolak Midtrans']], 400)]);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $this->actingAsRole('donor');

        $response = $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000, 'payment_method' => 'bca'])->assertStatus(502);

        $donation = Donation::firstOrFail();
        $this->assertSame('failed', $donation->status);
        $response->assertExactJson(['message' => 'Ditolak Midtrans', 'order_id' => $donation->order_id]);
    }

    #[DataProvider('internalFailureProvider')]
    public function test_donate_hides_internal_errors(array $config, int $status, array $body): void
    {
        config($config);
        Http::fake(['*' => Http::response($body, $status)]);
        $campaign = $this->makeCampaign($this->verifiedStudent());

        foreach (['bca', 'dana'] as $method) {
            $this->actingAsRole('donor');
            $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000, 'payment_method' => $method])
                ->assertStatus(502)
                ->assertJsonPath('message', 'Layanan pembayaran sedang tidak bisa dihubungi. Silakan coba lagi nanti.');
        }
        $this->assertSame(2, Donation::where('status', 'failed')->count());
    }

    public static function internalFailureProvider(): array
    {
        $message = 'Access denied, please check client or server key';

        return [
            'kunci belum diisi' => [['midtrans.server_key' => ''], 200, []],
            'kunci salah' => [[], 401, ['status_code' => '401', 'status_message' => $message, 'error_messages' => [$message]]],
            'Midtrans error' => [[], 500, []],
        ];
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
        foreach ([[], ['payment_method' => 'credit_card']] as $method) {
            $this->postJson("/api/campaigns/{$active->id}/donate", ['amount' => 5000] + $method)
                ->assertStatus(422)->assertJsonValidationErrors('payment_method');
        }
        // Status kampanye diperiksa lebih dulu daripada validasi input
        $this->postJson("/api/campaigns/{$draft->id}/donate", [])->assertStatus(422)
            ->assertExactJson(['message' => 'Kampanye ini sedang tidak aktif menerima donasi.']);
        $this->postJson("/api/campaigns/{$late->id}/donate", [])->assertStatus(422)
            ->assertExactJson(['message' => 'Batas waktu kampanye telah berakhir.']);
        $this->assertSame(0, Donation::count());
    }

    public function test_pending_donation_blocks_new_one_until_cancelled(): void
    {
        $this->fakeMidtrans(['status_code' => '404'], ['status_code' => '404']);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $other = $this->makeCampaign($this->verifiedStudent());
        $this->makeDonation($campaign, $this->makeUser());
        $this->actingAsRole('donor');
        $donate = fn ($target) => $this->postJson("/api/campaigns/{$target->id}/donate", ['amount' => 25000, 'payment_method' => 'ovo']);

        // Donasi pending milik orang lain tidak menahan
        $this->getJson('/api/my/donations/pending')->assertOk()->assertExactJson(['donation' => null]);
        $orderId = $donate($campaign)->assertCreated()->json('donation.order_id');

        $donate($other)->assertStatus(409)->assertJsonPath('order_id', $orderId);
        $this->assertSame(0, $other->donations()->count());
        $this->getJson('/api/my/donations/pending')->assertJsonPath('donation.order_id', $orderId)
            ->assertJsonPath('donation.campaign.slug', $campaign->slug);

        $this->postJson("/api/donations/{$orderId}/cancel")->assertOk()->assertJsonPath('donation.status', 'cancelled');
        Http::assertSent(fn ($request) => str_ends_with($request->url(), '/snap/v1/transactions/snap-1/cancel'));
        $this->postJson("/api/donations/{$orderId}/cancel")->assertStatus(422);
        $donate($other)->assertCreated();
    }

    public function test_only_owner_can_cancel(): void
    {
        Http::fake();
        $donation = $this->makeDonation($this->makeCampaign($this->verifiedStudent()), $this->makeUser());

        $this->postJson("/api/donations/{$donation->order_id}/cancel")->assertUnauthorized();
        foreach (['donor', 'admin'] as $role) {
            $this->actingAsRole($role);
            $this->postJson("/api/donations/{$donation->order_id}/cancel")->assertForbidden();
        }
        $this->assertSame('pending', $donation->fresh()->status);
        Http::assertNothingSent();
    }

    public function test_cancel_follows_midtrans_transaction(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->actingAsRole('donor'), ['snap_token' => 'snap-1']);
        $this->fakeMidtrans(['status_code' => '200', 'transaction_status' => 'cancel'], [], 'Transaction is on progress');

        $this->postJson("/api/donations/{$donation->order_id}/cancel")->assertOk()->assertJsonPath('donation.status', 'cancelled');

        Http::assertSent(fn ($request) => str_ends_with($request->url(), "/v2/{$donation->order_id}/cancel") && $request->body() === '');

        // Notifikasi yang terlambat tidak membuatnya menunggu lagi, tetapi uang yang masuk tetap tercatat
        $this->notify($donation->order_id, 'pending')->assertOk();
        $this->assertSame('cancelled', $donation->fresh()->status);
        $this->notify($donation->order_id, 'settlement')->assertOk();
        $this->assertSame('paid', $donation->fresh()->status);
        $this->assertSame(50000, $campaign->fresh()->collected_amount);
    }

    public function test_cancel_keeps_donation_that_was_already_paid(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->actingAsRole('donor'), ['snap_token' => 'snap-1']);
        $this->fakeMidtrans(['status_code' => '412'], ['status_code' => '200', 'transaction_status' => 'settlement'], 'Transaction is on progress');

        $this->postJson("/api/donations/{$donation->order_id}/cancel")->assertStatus(422)
            ->assertExactJson(['message' => 'Pembayaran donasi ini sudah diterima, jadi tidak bisa dibatalkan.']);
        $this->assertSame('paid', $donation->fresh()->status);
        $this->assertSame(50000, $campaign->fresh()->collected_amount);
    }

    public function test_cancel_fails_safely_when_midtrans_is_down(): void
    {
        $donation = $this->makeDonation($this->makeCampaign($this->verifiedStudent()), $this->actingAsRole('donor'), ['snap_token' => 'snap-1']);
        Http::fake(['*' => Http::response([], 500)]);

        $this->postJson("/api/donations/{$donation->order_id}/cancel")->assertStatus(502);
        $this->assertSame('pending', $donation->fresh()->status);
    }

    public function test_paid_or_overdue_donations_stop_blocking(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->actingAsRole('donor');
        $paid = $this->makeDonation($campaign, $donor, ['expired_at' => now()->addHour()]);
        $unused = $this->makeDonation($campaign, $donor, ['expired_at' => now()->subHour()]);
        $chosen = $this->makeDonation($campaign, $donor, ['expired_at' => now()->subHour()]);
        Http::fake([
            "*/{$paid->order_id}/status" => Http::response(['transaction_status' => 'settlement']),
            "*/{$unused->order_id}/status" => Http::response(['status_code' => '404']),
            "*/{$chosen->order_id}/status" => Http::response(['transaction_status' => 'pending']),
        ]);

        // Tagihan yang metodenya sudah dipilih masih bisa dibayar, jadi tetap menahan
        $this->getJson('/api/my/donations/pending')->assertJsonPath('donation.order_id', $chosen->order_id);
        $this->assertSame('paid', $paid->fresh()->status);
        $this->assertSame('expired', $unused->fresh()->status);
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
            ->assertJsonStructure(['donation' => ['campaign' => ['status', 'deadline_at'], 'payment_instruction']]);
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

    public function test_denied_card_can_be_retried_or_cancelled(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->actingAsRole('donor');
        $retried = $this->makeDonation($campaign, $donor, ['snap_token' => 'snap-1']);
        $cancelled = $this->makeDonation($campaign, $donor, ['snap_token' => 'snap-2']);
        $overdue = $this->makeDonation($campaign, $donor, ['snap_token' => 'snap-3', 'expired_at' => now()->subHour()]);
        $status = 'deny';
        Http::fake([
            '*/snap/v1/*' => Http::response([]),
            '*/v2/*/cancel' => Http::response(['status_code' => '412']),
            '*/v2/*/status' => function () use (&$status) {
                return Http::response(['transaction_status' => $status, 'fraud_status' => 'accept', 'payment_type' => 'credit_card']);
            },
        ]);
        $check = fn ($donation) => $this->getJson("/api/donations/{$donation->order_id}?refresh=1")->assertOk()->json('donation.status');

        $this->assertSame('pending', $check($retried));
        $this->assertSame('expired', $check($overdue));
        $this->postJson("/api/donations/{$cancelled->order_id}/cancel")->assertOk()->assertJsonPath('donation.status', 'cancelled');

        $status = 'capture';
        $this->assertSame('paid', $check($retried));
        $this->assertSame(50000, $campaign->fresh()->collected_amount);
    }

    public function test_card_is_paid_on_midtrans_page_with_3ds(): void
    {
        Http::fake(['*/snap/v1/transactions' => Http::response(['token' => 'snap-1', 'redirect_url' => 'https://pay.test/1'], 201)]);
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $this->actingAsRole('donor');

        $this->postJson("/api/campaigns/{$campaign->id}/donate", ['amount' => 25000, 'payment_method' => 'visa'])->assertCreated()
            ->assertJsonPath('donation.payment_instruction.method', 'visa');
        Http::assertSent(fn ($request) => $request['enabled_payments'] === ['credit_card'] && $request['credit_card'] === ['secure' => true]);
    }

    /** DANA: Core API menjawab 404 walaupun pembayarannya sudah diterima di halaman Snap. */
    public function test_snap_payment_unknown_to_core_api_is_still_recorded(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->actingAsRole('donor');
        $paid = $this->makeDonation($campaign, $donor, ['snap_token' => 'snap-1']);
        $cancelling = $this->makeDonation($campaign, $donor, ['snap_token' => 'snap-2']);
        $unused = $this->makeDonation($campaign, $donor, ['snap_token' => 'snap-3']);
        $settled = Http::response(['status_code' => '200', 'transaction_status' => 'settlement', 'payment_type' => 'dana']);
        Http::fake([
            '*/v2/*' => Http::response(['status_code' => '404', 'status_message' => "Transaction doesn't exist."]),
            '*/transactions/snap-1/status' => $settled,
            '*/transactions/snap-2/status' => $settled,
            '*/transactions/snap-2/cancel' => Http::response(['error_messages' => ['transaction has been succeed']], 409),
            '*/transactions/snap-3/status' => Http::response(['status_code' => '404'], 404),
        ]);

        $this->getJson("/api/donations/{$paid->order_id}?refresh=1")->assertOk()
            ->assertJsonPath('donation.status', 'paid')
            ->assertJsonPath('donation.payment_type', 'dana');
        $this->postJson("/api/donations/{$cancelling->order_id}/cancel")->assertStatus(422);
        $this->assertSame('paid', $cancelling->fresh()->status);
        $this->getJson("/api/donations/{$unused->order_id}?refresh=1")->assertJsonPath('donation.status', 'pending');
        $this->assertSame(100000, $campaign->fresh()->collected_amount);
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

    #[DataProvider('statusProvider')]
    public function test_webhook_status_mapping(string $midtrans, string $fraud, string $expected): void
    {
        $donation = $this->makeDonation($this->makeCampaign($this->verifiedStudent()), $this->makeUser());

        $this->notify($donation->order_id, $midtrans, ['fraud_status' => $fraud, 'refund_amount' => '10000.00'])->assertOk();

        $this->assertSame($expected, $donation->fresh()->status);
    }

    public static function statusProvider(): array
    {
        return [
            ['capture', 'accept', 'paid'], ['capture', 'challenge', 'pending'], ['settlement', '', 'paid'],
            ['pending', '', 'pending'], ['deny', '', 'failed'], ['cancel', '', 'cancelled'],
            ['expire', '', 'expired'], ['refund', '', 'refunded'], ['partial_refund', '', 'paid'], ['lainnya', '', 'pending'],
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

    public function test_webhook_is_never_trusted_without_server_key(): void
    {
        config(['midtrans.server_key' => '']);
        $donation = $this->makeDonation($this->makeCampaign($this->verifiedStudent()), $this->makeUser());

        $this->notify($donation->order_id, 'settlement', ['signature_key' => hash('sha512', "{$donation->order_id}20050000.00")])
            ->assertStatus(400);
        $this->assertSame('pending', $donation->fresh()->status);
    }

    public function test_webhook_rejects_malformed_payload_before_recording_it(): void
    {
        foreach (['order_id' => ['x'], 'transaction_status' => str_repeat('x', 31), 'gross_amount' => ['1']] as $field => $value) {
            $this->notify('URN-1', 'settlement', [$field => $value])->assertStatus(422)->assertJsonValidationErrors($field);
        }
        $this->notify(str_repeat('x', 65), 'settlement')->assertStatus(422);
        foreach ([[], ['refund_amount' => ['1']], ['refund_amount' => '-1']] as $refund) {
            $this->notify('URN-1', 'partial_refund', $refund)->assertStatus(422)->assertJsonValidationErrors('refund_amount');
        }

        $this->assertSame(0, MidtransNotification::count());
    }

    public function test_partial_refund_only_takes_back_the_refunded_part(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->actingAsRole('donor'));
        $refund = fn (string $total) => $this->notify($donation->order_id, 'partial_refund', ['refund_amount' => $total])->assertOk();
        $state = fn () => [
            ...array_values($donation->fresh()->only(['status', 'amount', 'refunded_amount'])),
            ...array_values($campaign->fresh()->only(['collected_amount', 'donors_count'])),
        ];
        $this->notify($donation->order_id, 'settlement')->assertOk();

        $refund('20000.00');
        $this->assertSame(['paid', 30000, 20000, 30000, 1], $state());
        // Midtrans mengirim kabar refund dua kali, dan kabar lunas bisa datang belakangan
        $refund('20000.00');
        $this->notify($donation->order_id, 'settlement')->assertOk();
        $this->assertSame(['paid', 30000, 20000, 30000, 1], $state());

        // Nominal dari Midtrans kumulatif, jadi kabar lama tidak mengembalikan nominalnya
        $refund('35000.00');
        $refund('20000.00');
        $this->assertSame(['paid', 15000, 35000, 15000, 1], $state());
        $this->getJson('/api/my/donations/impact')->assertJsonPath('impact.total_donated', 15000);
        $this->getJson('/api/leaderboard')->assertJsonPath('leaderboard.0.total_donated', 15000);
        $row = $this->readCsv('/api/my/donations/export')[0];
        $this->assertSame(['15000', '35000'], [$row['Jumlah'], $row['Dikembalikan']]);

        // Sisanya ikut dikembalikan: nominal awal tetap tercatat di riwayat
        $this->notify($donation->order_id, 'refund', ['refund_amount' => '50000.00'])->assertOk();
        $refund('35000.00');
        $this->assertSame(['refunded', 50000, 50000, 0, 0], $state());
    }

    #[DataProvider('fullRefundProvider')]
    public function test_full_refund_is_final_even_before_the_settlement_arrives(string $midtrans): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donation = $this->makeDonation($campaign, $this->makeUser());

        foreach ([$midtrans, 'settlement'] as $status) {
            $this->notify($donation->order_id, $status, ['refund_amount' => '50000.00'])->assertOk();
        }

        $this->assertSame(['refunded', 50000, 50000], array_values($donation->fresh()->only(['status', 'amount', 'refunded_amount'])));
        $this->assertSame([0, 0], [$campaign->fresh()->collected_amount, $campaign->fresh()->donors_count]);
    }

    public static function fullRefundProvider(): array
    {
        return [['refund'], ['partial_refund']];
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

    #[DataProvider('reversalProvider')]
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

    public static function reversalProvider(): array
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

    private function fakeMidtrans(array $cancel, array $status, ?string $sessionError = null): void
    {
        Http::fake([
            '*/snap/v1/transactions' => Http::response(['token' => 'snap-1'], 201),
            '*/snap/v1/transactions/*/cancel' => $sessionError
                ? Http::response(['error_messages' => [$sessionError]], 400)
                : Http::response(['canceled_at' => now()->toIso8601String()]),
            '*/v2/*/cancel' => Http::response($cancel),
            '*/v2/*/status' => Http::response($status),
        ]);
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
