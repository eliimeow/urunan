<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\CampaignDocument;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class CampaignTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private const JSON = ['Accept' => 'application/json'];

    protected function setUp(): void
    {
        parent::setUp();
    }

    private function payload(array $overrides = []): array
    {
        return $overrides + [
            'category_id' => $this->makeCategory()->id,
            'title' => 'Kampanye Baru',
            'short_description' => 'Ringkas',
            'story' => 'Cerita',
            'target_amount' => 500000,
            'deadline_at' => now()->addDays(5)->toDateString(),
            'documents' => [$this->fakeImage('bukti.png')],
        ];
    }

    public function test_categories_only_lists_active(): void
    {
        $this->makeCategory('aktif');
        $this->makeCategory('mati')->update(['is_active' => false]);

        $this->getJson('/api/categories')->assertOk()
            ->assertJsonCount(1, 'categories')->assertJsonPath('categories.0.slug', 'aktif');
    }

    public function test_index_filters_public_campaigns(): void
    {
        $owner = $this->verifiedStudent();
        $this->makeCampaign($owner, ['title' => 'Obat DBD', 'slug' => 'obat']);
        $this->makeCampaign($owner, ['title' => 'Laptop', 'slug' => 'laptop', 'is_featured' => true, 'category_id' => $this->makeCategory('kuliah')->id]);
        $this->makeCampaign($owner, ['title' => 'Selesai', 'slug' => 'selesai', 'status' => 'completed', 'published_at' => now()->subDay()]);
        $this->makeCampaign($owner, ['slug' => 'draft', 'status' => 'draft']);

        $slugs = fn (string $query) => array_column($this->getJson("/api/campaigns{$query}")->assertOk()->json('data'), 'slug');

        $this->assertSame(['laptop', 'obat', 'selesai'], $slugs(''));
        $this->assertSame(['laptop'], $slugs('?category=kuliah'));
        $this->assertSame(['obat'], $slugs('?search=%20dbd%20'));
        $this->assertSame(['laptop'], $slugs('?featured=1'));
        $this->getJson('/api/campaigns')->assertJsonPath('per_page', 12)
            ->assertJsonPath('data.0.user.student_profile.university', 'Universitas Contoh');
    }

    public function test_show_masks_anonymous_donors(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->makeUser('donor', ['name' => 'Siti']);
        $this->makeDonation($campaign, $donor, ['status' => 'paid', 'paid_at' => now()]);
        $this->makeDonation($campaign, $donor, ['status' => 'paid', 'paid_at' => now()->subHour(), 'is_anonymous' => true]);
        $this->makeDonation($campaign, $donor);

        $this->getJson("/api/campaigns/{$campaign->slug}")->assertOk()
            ->assertJsonStructure(['campaign' => ['category', 'user', 'updates', 'images']])
            // Nama berkas bukti bisa memuat data pribadi
            ->assertJsonMissingPath('campaign.documents');
        $response = $this->getJson("/api/campaigns/{$campaign->id}/donations")->assertOk()
            ->assertJsonPath('total', 2)
            ->assertJsonPath('data.0.donor_name', 'Siti')
            ->assertJsonPath('data.1.donor_name', 'Orang Baik');

        $this->assertSame(
            ['id', 'donor_name', 'avatar', 'is_anonymous', 'amount', 'message', 'paid_at', 'tier'],
            array_keys($response->json('data.0'))
        );
        $this->getJson('/api/campaigns/tidak-ada')->assertNotFound();
    }

    public function test_donations_sort_by_latest_or_largest(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner);
        $paid = fn ($amount, $at) => $this->makeDonation($campaign, $owner, ['status' => 'paid', 'amount' => $amount, 'paid_at' => $at]);
        $paid(10000, now());
        $paid(90000, now()->subDays(2));
        $paid(50000, now()->subDay());

        $amounts = fn (string $query) => array_column(
            $this->getJson("/api/campaigns/{$campaign->id}/donations{$query}")->assertOk()->json('data'),
            'amount'
        );
        $this->assertSame([10000, 50000, 90000], $amounts(''));
        $this->assertSame([90000, 50000, 10000], $amounts('?sort=largest'));

        $draft = $this->makeCampaign($owner, ['status' => 'draft']);
        $this->getJson("/api/campaigns/{$draft->id}/donations")->assertNotFound();
    }

    public function test_views_count_each_visitor_once(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $url = "/api/campaigns/{$campaign->id}/view";

        $this->postJson($url)->assertOk()->assertExactJson(['views_count' => 1]);
        $this->postJson($url)->assertExactJson(['views_count' => 1]);
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.9'])->postJson($url)->assertExactJson(['views_count' => 2]);
    }

    public function test_reactions_require_login_and_are_one_per_user(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner);
        $url = "/api/campaigns/{$campaign->id}/reaction";
        $summary = fn ($likes, $dislikes, $mine) => ['likes_count' => $likes, 'dislikes_count' => $dislikes, 'my_reaction' => $mine];

        $this->postJson($url, ['type' => 'like'])->assertStatus(401);
        $this->getJson("/api/campaigns/{$campaign->slug}")->assertJsonPath('engagement', $summary(0, 0, null));

        $this->actingAsRole('donor');
        $this->postJson($url, ['type' => 'love'])->assertJsonValidationErrors('type');
        $this->postJson($url, ['type' => 'like'])->assertExactJson($summary(1, 0, 'like'));
        $this->postJson($url, ['type' => 'like'])->assertExactJson($summary(1, 0, 'like'));
        $this->postJson($url, ['type' => 'dislike'])->assertExactJson($summary(0, 1, 'dislike'));

        $this->actingAsUser($owner);
        $this->postJson($url, ['type' => 'like'])->assertExactJson($summary(1, 1, 'like'));
        $this->getJson("/api/campaigns/{$campaign->slug}")->assertJsonPath('engagement.my_reaction', 'like');
        $this->postJson($url, ['type' => null])->assertExactJson($summary(0, 1, null));
    }

    public function test_gallery_images(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner);
        $url = "/api/campaigns/{$campaign->id}/images";
        $upload = fn (int $count) => $this->post($url, ['images' => array_map(fn () => $this->fakeImage(), range(1, $count))], self::JSON);

        $this->actingAsRole('student');
        $upload(1)->assertStatus(403);

        $this->actingAsUser($owner);
        $this->post($url, ['images' => [UploadedFile::fake()->create('x.svg', 1, 'image/svg+xml')]], self::JSON)->assertStatus(422);
        $images = $upload(2)->assertCreated()->assertJsonCount(2, 'images')->json('images');
        $this->assertSame($images[0]['path'], $campaign->fresh()->cover_image);

        $fileId = substr($images[0]['path'], strlen('/api/files/'));
        $this->assertDatabaseHas('stored_files', ['id' => $fileId, 'visibility' => 'public']);
        $this->get($images[0]['path'])->assertOk();
        $other = $this->makeCampaign($owner);
        $this->deleteJson("/api/campaigns/{$other->id}/images/{$images[0]['id']}")->assertNotFound();
        $this->deleteJson("{$url}/{$images[0]['id']}")->assertOk();
        $this->assertDatabaseMissing('stored_files', ['id' => $fileId]);
        $this->assertSame($images[1]['path'], $campaign->fresh()->cover_image);

        $upload(5)->assertCreated();
        $upload(5)->assertStatus(422)->assertJsonPath('message', 'Maksimal 10 foto per kampanye.');
        $this->assertSame(6, $campaign->images()->count());
    }

    public function test_fundraiser_profile_is_public_without_private_data(): void
    {
        $owner = $this->verifiedStudent();
        $this->makeCampaign($owner, ['collected_amount' => 70000, 'donors_count' => 2]);
        $this->makeCampaign($owner, ['status' => 'draft']);

        $response = $this->getJson("/api/fundraisers/{$owner->id}")->assertOk()
            ->assertJsonCount(1, 'campaigns')
            ->assertJsonPath('fundraiser.name', $owner->name)
            ->assertJsonPath('fundraiser.total_collected', 70000)
            ->assertJsonPath('fundraiser.student_profile.university', 'Universitas Contoh');
        foreach ([$owner->email, 'NIM-', 'account_number', 'ktm_path'] as $private) {
            $this->assertStringNotContainsString($private, $response->getContent());
        }

        $this->getJson("/api/fundraisers/{$this->makeUser('donor')->id}")->assertNotFound();
    }

    public function test_leaderboard_periods(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $a = $this->makeUser('donor', ['name' => 'A']);
        $b = $this->makeUser('donor', ['name' => 'B']);
        $paid = fn ($user, $amount, $at, $anonymous = false) => $this->makeDonation($campaign, $user, [
            'status' => 'paid', 'amount' => $amount, 'paid_at' => $at, 'is_anonymous' => $anonymous,
        ]);
        $paid($a, 100000, now());
        $paid($b, 20000, now());
        $paid($b, 900000, now()->subMonths(2));
        $paid($a, 5000000, now(), true);

        $all = $this->getJson('/api/leaderboard')->assertOk()->assertJsonPath('period', 'all')->json('leaderboard');
        $this->assertSame(['B', 'A'], array_column($all, 'donor_name'));
        $this->assertEquals([1, 2], array_column($all, 'rank_no'));

        $month = $this->getJson('/api/leaderboard?period=month')->assertOk()->assertJsonPath('period', 'month')->json('leaderboard');
        $this->assertSame(['A', 'B'], array_column($month, 'donor_name'));
        $this->assertEquals([100000, 20000], array_column($month, 'total_donated'));
        $this->assertEquals([1, 2], array_column($month, 'rank_no'));
    }

    public function test_report_campaign(): void
    {
        $url = "/api/campaigns/{$this->makeCampaign($this->verifiedStudent())->id}/report";

        $this->postJson($url, ['reason' => 'fraud', 'reporter_name' => 'Pelapor'])->assertCreated()
            ->assertJsonPath('report.status', 'open')->assertJsonPath('report.reporter_name', 'Pelapor');
        $this->postJson($url, ['reason' => 'salah'])->assertJsonValidationErrors('reason');
    }

    public function test_report_records_logged_in_reporter_and_needs_visible_campaign(): void
    {
        $student = $this->verifiedStudent();
        $reporter = $this->makeUser();
        $draft = $this->makeCampaign($student, ['status' => 'draft']);

        $this->postJson("/api/campaigns/{$draft->id}/report", ['reason' => 'fraud'])->assertNotFound();
        $this->withToken($reporter->createToken('web')->plainTextToken)
            ->postJson("/api/campaigns/{$this->makeCampaign($student)->id}/report", ['reason' => 'fraud'])->assertCreated()
            ->assertJsonPath('report.reporter_name', $reporter->name)
            ->assertJsonPath('report.reporter_email', $reporter->email);
    }

    public function test_search_treats_wildcards_as_text(): void
    {
        $owner = $this->verifiedStudent();
        $match = $this->makeCampaign($owner, ['title' => 'Diskon 50% Obat']);
        $this->makeCampaign($owner, ['title' => 'Biaya UKT']);

        foreach (['50%' => 1, '%' => 1, '_' => 0, 'OBAT' => 1, (string) $match->id => 0] as $search => $count) {
            $this->getJson('/api/campaigns?search=' . urlencode($search))->assertOk()->assertJsonCount($count, 'data');
        }
    }

    public function test_create_rejects_invalid_category_and_cover(): void
    {
        $this->actingAsUser($this->verifiedStudent());

        foreach (['abc', '1e30', 999999] as $category) {
            $this->postJson('/api/campaigns', $this->payload(['category_id' => $category]))->assertJsonValidationErrors('category_id');
        }
        $svg = UploadedFile::fake()->createWithContent('sampul.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>');
        $this->postJson('/api/campaigns', $this->payload(['cover_image' => $svg]))->assertJsonValidationErrors('cover_image');
    }

    public function test_create_requires_role_and_verified_profile(): void
    {
        $this->postJson('/api/campaigns', [])->assertStatus(401);

        $this->actingAsRole('donor');
        $this->postJson('/api/campaigns', [])->assertStatus(403)
            ->assertJsonPath('message', 'Anda tidak memiliki akses untuk fitur ini.');

        // Otorisasi diperiksa lebih dulu daripada validasi
        $this->actingAsRole('student');
        $this->postJson('/api/campaigns', [])->assertStatus(403)
            ->assertJsonPath('message', 'Profil mahasiswa Anda harus diverifikasi terlebih dahulu sebelum membuat kampanye.');

        $this->actingAsRole('admin');
        $this->postJson('/api/campaigns', [])->assertStatus(422);
        $this->postJson('/api/campaigns', $this->payload())->assertCreated();
    }

    public function test_student_creates_campaign(): void
    {
        $this->actingAsUser($this->verifiedStudent());

        $campaign = $this->post('/api/campaigns', $this->payload(['cover_image' => $this->fakeImage()]), self::JSON)
            ->assertCreated()
            ->assertJsonPath('message', 'Kampanye berhasil dibuat.')
            ->assertJsonPath('campaign.status', 'pending_review')
            ->assertJsonPath('campaign.category.slug', 'kesehatan')
            ->json('campaign');

        $this->assertMatchesRegularExpression('/^kampanye-baru-[a-z0-9]{5}$/', $campaign['slug']);
        $this->assertStringStartsWith('/api/files/', $campaign['cover_image']);
        $this->get($campaign['cover_image'])->assertOk();
        $this->assertDatabaseHas('campaign_documents', ['campaign_id' => $campaign['id'], 'type' => 'supporting', 'title' => 'bukti.png']);

        $this->postJson('/api/campaigns', $this->payload(['submit_for_review' => false, 'documents' => []]))->assertCreated()
            ->assertJsonPath('campaign.status', 'draft')->assertJsonPath('campaign.cover_image', null);
        $this->getJson('/api/my/campaigns')->assertOk()->assertJsonCount(2, 'campaigns')
            ->assertJsonStructure(['campaigns' => [['category', 'user' => ['student_profile']]]]);
    }

    public function test_submission_needs_one_to_five_valid_documents(): void
    {
        $this->actingAsUser($this->verifiedStudent());
        $submit = fn (array $documents) => $this->post('/api/campaigns', $this->payload(['documents' => $documents]), self::JSON);

        $submit([])->assertStatus(422)->assertJsonPath('errors.documents.0', 'Lampirkan minimal 1 bukti pendukung.');
        $submit(array_fill(0, 6, $this->fakeImage()))->assertJsonValidationErrors('documents');
        $submit([UploadedFile::fake()->create('x.exe', 1)])->assertJsonValidationErrors('documents.0');
        $submit([UploadedFile::fake()->create('besar.pdf', 5121, 'application/pdf')])
            ->assertJsonPath('errors', ['documents.0' => ['Ukuran tiap bukti maksimal 5 MB.']]);
        $this->assertSame([0, 0], [Campaign::count(), CampaignDocument::count()]);

        $submit([UploadedFile::fake()->create('pas.pdf', 5120, 'application/pdf'), ...array_fill(0, 4, $this->fakeImage())])->assertCreated();
        $this->assertSame(5, CampaignDocument::count());
    }

    public function test_generated_slug_and_document_title_fit_their_columns(): void
    {
        $this->actingAsUser($this->verifiedStudent());

        // Di slug, "@" menjadi "-at-", jadi hasilnya bisa jauh lebih panjang dari judulnya
        $campaign = $this->postJson('/api/campaigns', $this->payload(['title' => str_repeat('@', 160), 'submit_for_review' => false]))->assertCreated()->json('campaign');
        $this->assertLessThanOrEqual(190, strlen($campaign['slug']));

        // Tanpa judul, dokumen memakai nama berkasnya
        $upload = fn (string $name) => $this->post("/api/campaigns/{$campaign['id']}/documents", ['type' => 'receipt', 'file' => $this->fakeImage($name)], self::JSON)
            ->assertCreated()->json('document.title');
        $this->assertSame(str_repeat('a', 150), $upload(str_repeat('a', 200) . '.png'));
        $this->assertSame('rusak?.png', $upload("rusak\xff.png"));
    }

    public function test_update_checks_owner_and_resubmits_rejected_campaign(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner, ['status' => 'rejected', 'rejection_reason' => 'Kurang']);
        $this->makeDocument($campaign);

        $this->actingAsUser($this->verifiedStudent());
        $this->putJson("/api/campaigns/{$campaign->id}", ['target_amount' => 1])
            ->assertStatus(403)->assertJsonPath('message', 'Akses ditolak.');

        $this->actingAsUser($owner);
        $this->putJson("/api/campaigns/{$campaign->id}", ['title' => 'Judul Baru', 'status' => 'active', 'collected_amount' => 999])
            ->assertOk()
            ->assertJsonPath('campaign.title', 'Judul Baru')
            ->assertJsonPath('campaign.status', 'pending_review')
            ->assertJsonPath('campaign.rejection_reason', null)
            ->assertJsonPath('campaign.collected_amount', 0);

        $active = $this->makeCampaign($owner, ['cover_image' => '/storage/lama.png']);
        $this->actingAsRole('admin');
        $this->putJson("/api/campaigns/{$active->id}", ['title' => 'Oleh Admin'])->assertOk()
            ->assertJsonPath('campaign.status', 'active')->assertJsonPath('campaign.cover_image', '/storage/lama.png');
        $cover = $this->put("/api/campaigns/{$active->id}", ['cover_image' => $this->fakeImage()], self::JSON)
            ->assertOk()->json('campaign.cover_image');
        $this->assertStringStartsWith('/api/files/', $cover);

        // Sampul yang diganti ikut dihapus, kecuali masih tampil di galeri
        $replaceCover = fn () => $this->put("/api/campaigns/{$active->id}", ['cover_image' => $this->fakeImage()], self::JSON)
            ->assertOk()->json('campaign.cover_image');
        $second = $replaceCover();
        $this->get($cover)->assertNotFound();
        $active->images()->create(['path' => $second]);
        $replaceCover();
        $this->get($second)->assertOk();
    }

    public function test_owner_cannot_change_campaign_after_it_is_submitted(): void
    {
        $owner = $this->verifiedStudent();
        $this->actingAsUser($owner);
        $rename = fn (Campaign $campaign) => $this->putJson("/api/campaigns/{$campaign->id}", ['title' => 'Judul Lain']);

        foreach (['pending_review', 'active', 'completed', 'closed', 'suspended'] as $status) {
            $campaign = $this->makeCampaign($owner, ['status' => $status]);
            $rename($campaign)->assertForbidden()
                ->assertJsonPath('message', 'Kampanye yang sudah diajukan tidak bisa diubah lagi. Hubungi admin bila ada yang perlu diperbaiki.');
            $this->assertSame('Bantu Biaya Obat', $campaign->fresh()->title);
        }
        $rename($this->makeCampaign($owner, ['status' => 'draft']))->assertOk()->assertJsonPath('campaign.status', 'draft');
    }

    public function test_submit_for_review_is_owner_only(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner, ['status' => 'draft']);
        $url = "/api/campaigns/{$campaign->id}/submit-review";

        $this->actingAsRole('admin');
        $this->postJson($url)->assertStatus(403)->assertJsonPath('message', 'Akses ditolak.');

        $this->actingAsUser($owner);
        $this->postJson($url)->assertStatus(422)
            ->assertExactJson(['message' => 'Unggah minimal 1 bukti pendukung sebelum mengajukan kampanye.']);
        $this->makeDocument($campaign);
        $this->postJson($url)->assertOk()->assertJsonPath('campaign.status', 'pending_review');
        $this->postJson($url)->assertStatus(422)
            ->assertExactJson(['message' => 'Hanya kampanye draft atau ditolak yang dapat diajukan ulang.']);
    }

    public function test_documents_are_private(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner, ['status' => 'rejected']);
        $url = "/api/campaigns/{$campaign->id}/documents";

        $this->actingAsUser($owner);
        $this->post($url, ['type' => 'medical', 'file' => $this->fakeImage('surat.png')], self::JSON)->assertCreated()
            ->assertJsonPath('document.title', 'surat.png')->assertJsonPath('document.type', 'medical');
        $this->post($url, ['type' => 'medical', 'file' => UploadedFile::fake()->create('x.exe', 1)], self::JSON)
            ->assertStatus(422);
        $document = CampaignDocument::firstOrFail();
        $this->assertDatabaseHas('stored_files', ['id' => $document->file_path, 'visibility' => 'private', 'directory' => "campaign-documents/{$campaign->id}"]);
        // File privat tidak pernah bisa dibuka lewat URL publik
        $this->getJson("/api/files/{$document->file_path}")->assertStatus(404);

        $download = "/api/campaign-documents/{$document->id}/download";
        $this->get($download)->assertOk();

        $this->actingAsRole('donor');
        $this->getJson($download)->assertStatus(403)->assertJsonPath('message', 'Akses ditolak.');
        $this->actingAsRole('student');
        $this->postJson($url, [])->assertStatus(403)->assertJsonPath('message', 'Akses ditolak.');

        $this->actingAsRole('admin');
        $this->get($download)->assertOk();
        \App\Models\StoredFile::whereKey($document->file_path)->delete();
        $this->getJson($download)->assertStatus(404)->assertExactJson(['message' => 'File tidak ditemukan.']);
    }

    public function test_campaign_updates(): void
    {
        $owner = $this->verifiedStudent();
        $campaign = $this->makeCampaign($owner);
        $url = "/api/campaigns/{$campaign->id}/updates";

        $this->actingAsUser($owner);
        $update = $this->post($url, ['title' => 'Kabar', 'content' => 'Membaik', 'image' => $this->fakeImage()], self::JSON)
            ->assertCreated()->assertJsonPath('message', 'Kabar terbaru berhasil dipublikasikan.')->json('update');
        $this->assertStringStartsWith('/api/files/', $update['image']);

        $this->actingAsRole('student');
        $this->postJson($url, [])->assertStatus(403)->assertJsonPath('message', 'Akses ditolak.');
        $this->assertSame(1, $campaign->updates()->count());
    }

    public function test_unreviewed_campaigns_are_only_visible_to_owner_and_admin(): void
    {
        $owner = $this->verifiedStudent();
        $url = fn (string $status) => '/api/campaigns/' . $this->makeCampaign($owner, ['status' => $status])->slug;
        $hidden = array_map($url, ['draft', 'pending_review', 'rejected']);

        foreach ($hidden as $path) {
            $this->getJson($path)->assertStatus(404)->assertExactJson(['message' => 'Kampanye tidak ditemukan.']);
        }
        foreach (['active', 'completed', 'closed'] as $status) {
            $this->getJson($url($status))->assertOk();
        }

        $this->actingAsRole('donor');
        $this->getJson($hidden[0])->assertStatus(404);
        $this->actingAsUser($owner);
        $this->getJson($hidden[0])->assertOk();
        $this->actingAsRole('admin');
        $this->getJson($hidden[0])->assertOk();
    }
}
