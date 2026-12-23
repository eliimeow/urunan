<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\Disbursement;
use App\Models\User;
use App\Models\UserNotification;
use App\Services\Donation\PaymentStatusService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private User $owner;
    private Campaign $campaign;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = $this->verifiedStudent();
        $this->campaign = $this->makeCampaign($this->owner);
    }

    /** @return array<int, array{string, string}> Jenis dan judul, terbaru dulu */
    private function inbox(User $user): array
    {
        return UserNotification::where('user_id', $user->id)->orderByDesc('id')->get()
            ->map(fn ($row) => [$row->type, $row->title])->all();
    }

    private function pay(User $donor, array $attributes = []): void
    {
        $donation = $this->makeDonation($this->campaign, $donor, $attributes);
        // Midtrans bisa mengirim kabar yang sama berkali-kali
        app(PaymentStatusService::class)->sync($donation, ['transaction_status' => 'settlement']);
        app(PaymentStatusService::class)->sync($donation, ['transaction_status' => 'settlement']);
    }

    public function test_owner_is_told_once_about_each_paid_donation(): void
    {
        $this->pay($this->makeUser('donor', ['name' => 'Budi']));
        $this->assertSame([['donation', 'Donasi masuk Rp 50.000']], $this->inbox($this->owner));
        $this->assertStringContainsString('Budi', UserNotification::first()->body);

        $this->makeDonation($this->campaign, $this->makeUser());
        $this->assertCount(1, $this->inbox($this->owner));
    }

    public function test_hidden_donor_names_stay_hidden(): void
    {
        $this->pay($this->makeUser('donor', ['name' => 'Rahasia Satu']), ['is_anonymous' => true]);
        $this->pay($this->makeUser('donor', ['name' => 'Rahasia Dua', 'hide_name' => true]));

        $this->assertSame(2, UserNotification::count());
        foreach (UserNotification::all() as $notification) {
            $this->assertStringContainsString('Orang Baik', $notification->body);
            $this->assertStringNotContainsString('Rahasia', $notification->body);
        }
    }

    public function test_owner_is_told_about_admin_decisions(): void
    {
        $rejected = $this->makeCampaign($this->owner, ['status' => 'pending_review']);
        $approved = $this->makeCampaign($this->owner, ['status' => 'pending_review']);
        $disbursement = Disbursement::create([
            'campaign_id' => $this->campaign->id, 'amount' => 20000, 'platform_fee' => 0, 'bank_name' => 'BCA',
            'account_number' => '123', 'account_holder' => 'Budi', 'status' => 'pending',
        ]);
        $applicant = $this->makeUser();
        $profile = $this->makeProfile($applicant, ['verification_status' => 'pending']);

        $this->actingAsRole('admin');
        $reason = str_repeat('Bukti buram. ', 30);
        $this->postJson("/api/admin/campaigns/{$rejected->id}/review", ['action' => 'reject', 'rejection_reason' => $reason])->assertOk();
        $this->postJson("/api/admin/campaigns/{$approved->id}/review", ['action' => 'approve'])->assertOk();
        // Aksi lain bukan keputusan peninjauan
        $this->postJson("/api/admin/campaigns/{$approved->id}/review", ['action' => 'toggle_featured'])->assertOk();
        $this->post("/api/admin/disbursements/{$disbursement->id}/process", ['status' => 'processed', 'proof' => $this->fakeImage()], ['Accept' => 'application/json'])->assertOk();
        $this->postJson("/api/admin/students/{$profile->id}/review", ['action' => 'approve'])->assertOk();

        $this->assertSame(
            ['disbursement_processed', 'campaign_approved', 'campaign_rejected'],
            array_column($this->inbox($this->owner), 0)
        );
        $this->assertSame([['verification_approved', 'Verifikasi mahasiswa disetujui']], $this->inbox($applicant));
        $this->assertLessThanOrEqual(300, UserNotification::all()->max(fn ($row) => mb_strlen($row->body)));
    }

    public function test_updates_reach_donors_and_savers_once(): void
    {
        $donor = $this->makeUser();
        $saver = $this->makeUser();
        $unpaid = $this->makeUser();
        $this->makeDonation($this->campaign, $donor, ['status' => 'paid', 'paid_at' => now()]);
        $this->makeDonation($this->campaign, $donor, ['status' => 'paid', 'paid_at' => now()]);
        $this->makeDonation($this->campaign, $unpaid);
        foreach ([$donor, $saver, $this->owner] as $user) {
            $this->actingAsUser($user);
            $this->putJson("/api/campaigns/{$this->campaign->id}/save", ['saved' => true])->assertOk();
        }

        $this->actingAsUser($this->owner);
        $this->postJson("/api/campaigns/{$this->campaign->id}/updates", ['title' => 'Sudah berobat', 'content' => 'Isi'])->assertCreated();

        $this->assertSame([['campaign_update', 'Kabar baru: Sudah berobat']], $this->inbox($donor));
        $this->assertCount(1, $this->inbox($saver));
        $this->assertSame([], $this->inbox($unpaid));
        $this->assertSame([], $this->inbox($this->owner));
    }

    public function test_updates_of_hidden_campaigns_are_not_announced(): void
    {
        $donor = $this->makeUser();
        $this->makeDonation($this->campaign, $donor, ['status' => 'paid', 'paid_at' => now()]);
        $this->campaign->update(['status' => 'rejected']);

        $this->actingAsUser($this->owner);
        $this->postJson("/api/campaigns/{$this->campaign->id}/updates", ['title' => 'A', 'content' => 'B'])->assertCreated();

        $this->assertSame([], $this->inbox($donor));
    }

    public function test_reading_only_touches_own_notifications(): void
    {
        $this->pay($this->makeUser());
        $this->pay($this->makeUser());
        [$first, $second] = UserNotification::orderBy('id')->pluck('id')->all();

        $this->actingAsRole('donor');
        $this->getJson('/api/my/notifications')->assertOk()->assertJsonPath('total', 0);
        $this->postJson('/api/my/notifications/read', ['id' => $first])->assertOk();
        $this->postJson('/api/my/notifications/read')->assertOk();

        $this->actingAsUser($this->owner);
        $this->getJson('/api/my/notifications/unread-count')->assertExactJson(['unread_count' => 2]);
        $this->getJson('/api/my/notifications')->assertJsonPath('data.0.id', $second)->assertJsonMissingPath('data.0.user_id');
        $this->postJson('/api/my/notifications/read', ['id' => $first])->assertJsonPath('unread_count', 1);
        $this->postJson('/api/my/notifications/read')->assertJsonPath('unread_count', 0);
    }

    public function test_notifications_require_login(): void
    {
        $this->getJson('/api/my/notifications')->assertUnauthorized();
        $this->getJson('/api/my/notifications/unread-count')->assertUnauthorized();
        $this->postJson('/api/my/notifications/read')->assertUnauthorized();
    }
}
