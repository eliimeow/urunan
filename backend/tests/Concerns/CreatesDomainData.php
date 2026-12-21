<?php

namespace Tests\Concerns;

use App\Models\Campaign;
use App\Models\CampaignDocument;
use App\Models\Category;
use App\Models\Donation;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;

trait CreatesDomainData
{
    protected function makeUser(string $role = 'donor', array $attributes = []): User
    {
        return User::factory()->create($attributes + ['role' => $role, 'is_active' => true])->fresh();
    }

    protected function actingAsRole(string $role): User
    {
        return $this->actingAsUser($this->makeUser($role));
    }

    protected function actingAsUser(User $user): User
    {
        Sanctum::actingAs($user);

        return $user;
    }

    protected function makeProfile(User $user, array $attributes = []): StudentProfile
    {
        return StudentProfile::create($attributes + [
            'user_id' => $user->id,
            'nim' => 'NIM-' . $user->id,
            'university' => 'Universitas Contoh',
            'major' => 'Informatika',
            'ktm_path' => 'private/ktm.png',
            'selfie_path' => 'private/selfie.png',
            'bank_name' => 'BCA',
            'account_number' => '1234567890',
            'account_holder' => $user->name,
            'verification_status' => 'approved',
        ]);
    }

    protected function verifiedStudent(): User
    {
        $student = $this->makeUser('student');
        $this->makeProfile($student);

        return $student->fresh();
    }

    protected function makeCategory(string $slug = 'kesehatan'): Category
    {
        return Category::firstOrCreate(['slug' => $slug], ['name' => ucfirst($slug), 'is_active' => true]);
    }

    protected function makeCampaign(User $owner, array $attributes = []): Campaign
    {
        return Campaign::create($attributes + [
            'user_id' => $owner->id,
            'category_id' => $this->makeCategory()->id,
            'title' => 'Bantu Biaya Obat',
            'slug' => 'bantu-' . uniqid(),
            'short_description' => 'Ringkasan',
            'story' => 'Cerita',
            'target_amount' => 1000000,
            'deadline_at' => now()->addDays(10),
            'status' => 'active',
            'published_at' => now(),
        ])->fresh();
    }

    protected function makeDocument(Campaign $campaign): CampaignDocument
    {
        return CampaignDocument::create(['campaign_id' => $campaign->id, 'type' => 'supporting', 'title' => 'Bukti', 'file_path' => 'x']);
    }

    protected function makeDonation(Campaign $campaign, User $donor, array $attributes = []): Donation
    {
        return Donation::create($attributes + [
            'order_id' => 'URN-' . uniqid(),
            'campaign_id' => $campaign->id,
            'user_id' => $donor->id,
            'amount' => 50000,
            'status' => 'pending',
        ])->fresh();
    }

    /** PNG 1x1 asli, sehingga test tidak membutuhkan ekstensi GD. */
    protected function fakeImage(string $name = 'foto.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        ));
    }
}
