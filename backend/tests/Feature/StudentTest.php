<?php

namespace Tests\Feature;

use App\Models\Disbursement;
use App\Models\StudentProfile;
use App\Services\Disbursement\DisbursementService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\Concerns\ReadsCsv;
use Tests\TestCase;

class StudentTest extends TestCase
{
    use CreatesDomainData, ReadsCsv, RefreshDatabase;

    private const PROFILE = [
        'nim' => '123', 'university' => 'UTM', 'major' => 'TI',
        'bank_name' => 'BCA', 'account_number' => '987654', 'account_holder' => 'Budi',
    ];

    public function test_submit_profile_and_resubmit_keeps_files(): void
    {
        $user = $this->actingAsUser($this->makeUser());
        $this->getJson('/api/student/profile')->assertOk()->assertExactJson(['profile' => null]);
        $this->postJson('/api/student/profile', self::PROFILE)->assertJsonValidationErrors(['ktm', 'selfie']);

        $this->post('/api/student/profile', self::PROFILE + ['ktm' => $this->fakeImage(), 'selfie' => $this->fakeImage()], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('message', 'Pengajuan verifikasi mahasiswa berhasil dikirim.')
            ->assertJsonPath('profile.verification_status', 'pending')
            ->assertJsonMissingPath('profile.account_number')
            ->assertJsonMissingPath('profile.ktm_path');

        $profile = StudentProfile::firstOrFail();
        $this->assertSame('987654', $profile->account_number);
        $this->assertDatabaseHas('stored_files', ['id' => $profile->ktm_path, 'visibility' => 'private', 'directory' => "student-kyc/{$user->id}"]);
        $oldKtm = $profile->ktm_path;
        $profile->update(['verification_status' => 'rejected', 'rejection_reason' => 'Buram', 'reviewed_at' => now()]);

        $this->actingAsUser($user->fresh());
        $this->postJson('/api/student/profile', ['major' => 'SI'] + self::PROFILE)->assertOk();
        $updated = $profile->fresh();
        $this->assertSame(
            ['SI', 'pending', null, null, $profile->ktm_path],
            [$updated->major, $updated->verification_status, $updated->rejection_reason, $updated->reviewed_at, $updated->ktm_path]
        );

        // Mengganti KTM menghapus file lama dari database
        $this->post('/api/student/profile', self::PROFILE + ['ktm' => $this->fakeImage()], ['Accept' => 'application/json'])->assertOk();
        $this->assertDatabaseMissing('stored_files', ['id' => $oldKtm]);
        $this->assertDatabaseHas('stored_files', ['id' => $profile->fresh()->ktm_path]);
    }

    public function test_nim_is_unique_per_university(): void
    {
        $this->makeProfile($this->makeUser('student'), ['nim' => '123', 'university' => 'UTM']);
        $this->actingAsRole('donor');

        $this->postJson('/api/student/profile', self::PROFILE)->assertJsonValidationErrors([
            'university' => 'NIM ini sudah terdaftar di universitas tersebut.',
            'ktm' => 'Foto KTM wajib diisi.',
        ]);
        $this->postJson('/api/student/profile', ['entry_year' => 'abc', 'nim' => str_repeat('1', 31)])
            ->assertJsonValidationErrors([
                'entry_year' => 'Tahun Masuk tidak valid.',
                'nim' => 'NIM maksimal 30 karakter.',
                'bank_name' => 'Nama Bank wajib diisi.',
            ]);
    }

    public function test_request_disbursement_respects_available_balance(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner, ['collected_amount' => 100000]);
        $url = "/api/campaigns/{$campaign->id}/disbursements";
        $this->actingAsUser($owner);

        $this->postJson($url, ['amount' => 70000, 'note' => 'Obat'])->assertCreated()
            ->assertJsonPath('message', 'Permintaan pencairan dana berhasil diajukan.')
            ->assertJsonPath('disbursement.status', 'pending')
            ->assertJsonPath('disbursement.bank_name', 'BCA');
        $this->postJson($url, ['amount' => 30001])->assertStatus(422)
            ->assertJsonValidationErrors(['amount' => 'Saldo tersedia untuk dicairkan hanya Rp 30.000.']);
        $this->postJson($url, ['amount' => 9999])->assertStatus(422)->assertJsonValidationErrors('amount');

        Disbursement::query()->update(['amount' => 95000]);
        $this->postJson($url, ['amount' => 10000])->assertStatus(422)
            ->assertExactJson(['message' => 'Saldo tersedia untuk dicairkan hanya Rp 5.000']);

        // Pencairan yang gagal tidak mengurangi saldo
        Disbursement::query()->update(['status' => 'failed']);
        $this->postJson($url, ['amount' => 100000])->assertCreated();
    }

    public function test_disbursement_history_covers_all_own_campaigns_only(): void
    {
        $owner = $this->verifiedStudent();
        $other = $this->verifiedStudent();
        $make = fn ($user, string $title, string $status, int $amount) => Disbursement::create([
            'campaign_id' => $this->makeCampaign($user, ['title' => $title])->id, 'amount' => $amount, 'status' => $status,
            'bank_name' => 'BCA', 'account_number' => '1234567890', 'account_holder' => 'Budi',
        ]);
        $make($owner, 'Obat', 'processed', 20000);
        $make($owner, 'Kos', 'pending', 30000);
        $make($owner, 'UKT', 'processed', 50000);
        $make($other, 'Orang lain', 'processed', 99000);
        $titles = fn (string $query = '') => array_column(array_column(
            $this->getJson("/api/my/disbursements{$query}")->assertOk()->json('data'), 'campaign'), 'title');

        $this->getJson('/api/my/disbursements')->assertUnauthorized();
        $this->actingAsUser($owner);
        $this->assertSame(['UKT', 'Kos', 'Obat'], $titles());
        $this->assertSame(['UKT', 'Obat'], $titles('?status=processed'));
        $this->getJson('/api/my/disbursements')->assertJsonMissingPath('data.0.account_number');
        $this->getJson('/api/my/disbursements/summary')->assertOk()->assertExactJson(['summary' => [
            'pending' => ['count' => 1, 'amount' => 30000],
            'processed' => ['count' => 2, 'amount' => 70000],
            'failed' => ['count' => 0, 'amount' => 0],
        ]]);

        $exported = fn (string $query = '') => array_column($this->readCsv("/api/my/disbursements/export{$query}"), 'Kampanye');
        foreach (['' => ['UKT', 'Kos', 'Obat'], '?status=processed' => ['UKT', 'Obat'], '?q=kos' => ['Kos'], '?q=kos&status=processed' => []] as $query => $expected) {
            $this->assertSame($expected, $titles($query), $query);
            $this->assertSame($expected, $exported($query), $query);
        }
        $row = $this->readCsv('/api/my/disbursements/export')[0];
        $this->assertArrayNotHasKey('Nomor Rekening', $row);
        $this->assertArrayNotHasKey('Email Pemilik', $row);

        // Admin pun hanya melihat miliknya sendiri di sini
        $this->actingAsRole('admin');
        $this->assertSame([], $titles());
        $this->assertSame([], $exported());
        $this->actingAsRole('donor');
        $this->getJson('/api/my/disbursements')->assertForbidden();
        $this->getJson('/api/my/disbursements/export')->assertForbidden();
    }

    public function test_request_disbursement_guards(): void
    {
        $owner = $this->verifiedStudent();
        $url = "/api/campaigns/{$this->makeCampaign($owner, ['collected_amount' => 100000])->id}/disbursements";

        $this->actingAsRole('admin');
        $this->postJson($url, [])->assertStatus(403)->assertJsonPath('message', 'Akses ditolak.');

        $owner->studentProfile->update(['account_number' => null]);
        $this->actingAsUser($owner->fresh());
        $this->postJson($url, [])->assertStatus(422)
            ->assertExactJson(['message' => 'Data rekening bank pada profil mahasiswa belum lengkap.']);

        $owner->studentProfile->update(['verification_status' => 'pending']);
        $this->actingAsUser($owner->fresh());
        $this->postJson($url, [])->assertStatus(403)->assertJsonPath('message', 'Profil mahasiswa belum terverifikasi.');
    }

    public function test_balance_is_rechecked_with_fresh_data_when_creating_disbursement(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner, ['collected_amount' => 100000]);
        $service = app(DisbursementService::class);

        // Dua permintaan memegang data kampanye yang sama, saldo hanya cukup untuk satu
        $stale = clone $campaign;
        $service->request($campaign, $owner->studentProfile, 80000, null);

        $this->expectExceptionMessage('Saldo tersedia untuk dicairkan hanya Rp 20.000');
        $service->request($stale, $owner->studentProfile, 80000, null);
    }
}
