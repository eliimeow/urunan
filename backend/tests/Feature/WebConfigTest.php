<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class WebConfigTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private const URL = '/api/admin/web-config';

    private function announcement(array $overrides = []): array
    {
        return $overrides + [
            'is_active' => true,
            'tone' => 'warning',
            'message' => 'Pemeliharaan malam ini.',
            'link_label' => null,
            'target' => 'internal',
            'href' => null,
        ];
    }

    public function test_only_admins_can_use_web_config(): void
    {
        $endpoints = [
            ['GET', '/announcement'], ['PUT', '/announcement'], ['GET', '/faqs'], ['PUT', '/faqs'],
            ['PUT', '/terms'], ['PUT', '/contact'], ['GET', '/marquee'], ['PUT', '/marquee'],
            ['GET', '/categories'], ['POST', '/categories'], ['GET', '/messages'], ['GET', '/messages/export'],
        ];

        foreach ($endpoints as [$method, $path]) {
            $this->json($method, self::URL . $path)->assertUnauthorized();
        }
        $this->actingAsRole('student');
        foreach ($endpoints as [$method, $path]) {
            $this->json($method, self::URL . $path)->assertForbidden();
        }
    }

    public function test_announcement_is_public_only_while_active(): void
    {
        $this->getJson('/api/announcement')->assertOk()->assertJsonPath('announcement', null);
        $this->actingAsRole('admin');

        $this->putJson(self::URL . '/announcement', $this->announcement(['link_label' => 'Lihat', 'href' => '/leaderboard']))->assertOk();
        $this->getJson('/api/announcement')
            ->assertJsonPath('announcement.message', 'Pemeliharaan malam ini.')
            ->assertJsonPath('announcement.href', '/leaderboard');

        $this->putJson(self::URL . '/announcement', $this->announcement(['is_active' => false]))->assertOk();
        $this->getJson('/api/announcement')->assertJsonPath('announcement', null);
        $this->getJson(self::URL . '/announcement')->assertJsonPath('announcement.href', null);
    }

    public function test_announcement_rules(): void
    {
        $this->actingAsRole('admin');
        $send = fn (array $overrides) => $this->putJson(self::URL . '/announcement', $this->announcement($overrides));

        $send(['message' => ''])->assertJsonValidationErrors('message');
        $send(['message' => '', 'is_active' => false])->assertOk();
        $send(['link_label' => 'Lihat'])->assertJsonValidationErrors('href');
        $send(['href' => '/leaderboard'])->assertJsonValidationErrors('link_label');
        $send(['link_label' => 'Lihat', 'href' => '//contoh.id'])->assertJsonValidationErrors('href');
        $send(['link_label' => 'Lihat', 'target' => 'external', 'href' => 'http://contoh.id'])->assertJsonValidationErrors('href');
    }

    public function test_faqs_have_defaults_and_can_be_replaced_or_emptied(): void
    {
        $this->getJson('/api/home')->assertJsonCount(5, 'faqs');
        $this->actingAsRole('admin');

        $this->putJson(self::URL . '/faqs', ['faqs' => [['question' => 'A?', 'answer' => '']]])->assertJsonValidationErrors('faqs.0.answer');
        $faqs = [['question' => 'B?', 'answer' => 'b'], ['question' => 'A?', 'answer' => 'a']];
        $this->putJson(self::URL . '/faqs', ['faqs' => $faqs])->assertOk();
        $this->getJson('/api/home')->assertJsonPath('faqs', $faqs);

        $this->putJson(self::URL . '/faqs', ['faqs' => []])->assertOk();
        $this->getJson('/api/home')->assertJsonPath('faqs', []);
    }

    public function test_marquee_follows_sort_period_limit_and_visibility(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->makeUser();
        foreach ([[50000, 40], [20000, 3], [90000, 2], [10000, 0]] as [$amount, $daysAgo]) {
            $this->makeDonation($campaign, $donor, ['status' => 'paid', 'amount' => $amount, 'paid_at' => now()->subDays($daysAgo)->subHour()]);
        }
        $amounts = fn () => array_column($this->getJson('/api/home')->assertOk()->json('marquee.donations'), 'amount');
        $this->assertSame([10000, 90000, 20000, 50000], $amounts());

        $this->actingAsRole('admin');
        $base = ['is_active' => true, 'sort' => 'highest', 'period' => 'all', 'limit' => 2, 'speed' => 'fast'];
        $save = fn (array $changes) => $this->putJson(self::URL . '/marquee', $changes + $base);

        $save(['limit' => 31, 'sort' => 'lain', 'period' => 'tahun', 'speed' => 'kilat'])
            ->assertJsonValidationErrors(['limit', 'sort', 'period', 'speed']);

        $save([])->assertOk();
        $this->assertSame([90000, 50000], $amounts());
        $this->getJson('/api/home')->assertJsonPath('marquee.speed', 'fast')->assertJsonCount(4, 'recent_donations');

        $save(['period' => 'month', 'limit' => 10])->assertOk();
        $this->assertSame([90000, 20000, 10000], $amounts());
        $save(['sort' => 'latest', 'period' => 'day'])->assertOk();
        $this->assertSame([10000], $amounts());
        $save(['sort' => 'random', 'period' => 'week', 'limit' => 10])->assertOk();
        $this->assertEqualsCanonicalizing([10000, 90000, 20000], $amounts());

        $save(['is_active' => false])->assertOk();
        $this->getJson('/api/home')->assertJsonPath('marquee', null)->assertJsonCount(4, 'recent_donations');
    }

    public function test_terms_have_defaults_and_can_be_replaced_but_not_emptied(): void
    {
        $this->getJson('/api/terms')->assertOk()->assertJsonCount(10, 'terms')->assertJsonPath('updated_at', null);
        $this->actingAsRole('admin');

        $terms = [['title' => 'B', 'body' => 'b'], ['title' => 'A', 'body' => 'a']];
        $this->putJson(self::URL . '/terms', ['terms' => []])->assertJsonValidationErrors('terms');
        $this->putJson(self::URL . '/terms', ['terms' => [$terms[0], $terms[0]]])->assertJsonValidationErrors('terms.0.title');
        $this->putJson(self::URL . '/terms', ['terms' => $terms])->assertOk();

        $this->assertNotNull($this->getJson('/api/terms')->assertJsonPath('terms', $terms)->json('updated_at'));
    }

    public function test_contact_is_empty_until_filled_and_rejects_unsafe_values(): void
    {
        $empty = ['email' => null, 'whatsapp' => null, 'instagram' => null, 'address' => null, 'hours' => null];
        $this->getJson('/api/contact')->assertOk()->assertJsonPath('contact', $empty);
        $this->actingAsRole('admin');

        $this->putJson(self::URL . '/contact', ['email' => 'bukan-email', 'whatsapp' => '0812', 'instagram' => 'a/../b'] + $empty)
            ->assertJsonValidationErrors(['email', 'whatsapp', 'instagram']);

        $contact = ['email' => 'kontak@example.com', 'whatsapp' => '6281234567890'] + $empty;
        $this->putJson(self::URL . '/contact', $contact)->assertOk();
        $this->getJson('/api/contact')->assertJsonPath('contact.email', 'kontak@example.com')->assertJsonPath('contact.hours', null);
    }

    public function test_admin_manages_categories(): void
    {
        $used = $this->makeCategory();
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $campaign->delete();
        $this->actingAsRole('admin');
        $input = ['name' => 'Alat Kuliah', 'icon' => 'laptop', 'is_active' => true];

        $this->postJson(self::URL . '/categories', $input)->assertCreated();
        $this->postJson(self::URL . '/categories', $input)->assertJsonValidationErrors('name');
        $this->postJson(self::URL . '/categories', ['name' => 'Lain', 'icon' => 'tidak-ada'] + $input)->assertJsonValidationErrors('icon');

        $this->postJson(self::URL . '/categories', ['name' => str_repeat('@', 80)] + $input)->assertCreated();
        $this->assertLessThanOrEqual(100, strlen(Category::latest('id')->value('slug')));

        $category = Category::where('slug', 'alat-kuliah')->firstOrFail();
        $this->putJson(self::URL . "/categories/{$category->id}", ['name' => 'Perangkat', 'is_active' => false] + $input)->assertOk();
        $this->assertSame('alat-kuliah', $category->refresh()->slug);
        $this->assertNotContains('Perangkat', array_column($this->getJson('/api/categories')->json('categories'), 'name'));

        $this->deleteJson(self::URL . "/categories/{$used->id}")->assertStatus(409);
        $this->deleteJson(self::URL . "/categories/{$category->id}")->assertOk();
        $this->assertSame(
            ['category.created', 'category.created', 'category.updated', 'category.deleted'],
            AuditLog::orderBy('id')->pluck('action')->all()
        );
    }

    public function test_new_campaigns_cannot_use_an_inactive_category(): void
    {
        $category = $this->makeCategory();
        $category->update(['is_active' => false]);
        $this->actingAsUser($this->verifiedStudent());

        $this->postJson('/api/campaigns', ['category_id' => $category->id])->assertJsonValidationErrors('category_id');
    }

    public function test_hidden_messages_disappear_from_public_pages_but_keep_the_donation(): void
    {
        $campaign = $this->makeCampaign($this->verifiedStudent());
        $donor = $this->makeUser();
        $donation = $this->makeDonation($campaign, $donor, ['status' => 'paid', 'paid_at' => now(), 'message' => 'Kata kasar']);
        $this->makeDonation($campaign, $donor, ['status' => 'paid', 'paid_at' => now()]);
        $this->makeDonation($campaign, $donor, ['message' => 'Belum dibayar']);
        $this->actingAsRole('admin');

        $this->getJson(self::URL . '/messages?status=visible&q=kasar')->assertOk()->assertJsonCount(1, 'messages');
        $this->putJson(self::URL . "/messages/{$donation->id}", ['hidden' => true])->assertOk();

        $this->getJson(self::URL . '/messages?status=visible')->assertJsonCount(0, 'messages');
        $this->getJson(self::URL . '/messages?status=hidden')->assertJsonCount(1, 'messages');
        $public = [
            $this->getJson('/api/home')->assertJsonCount(2, 'recent_donations'),
            $this->getJson("/api/campaigns/{$campaign->id}/donations")->assertJsonPath('total', 2),
        ];
        foreach ($public as $response) {
            $this->assertStringNotContainsString('Kata kasar', $response->getContent());
        }

        $this->putJson(self::URL . "/messages/{$donation->id}", ['hidden' => false])->assertOk();
        $this->assertStringContainsString('Kata kasar', $this->getJson('/api/home')->getContent());
        $this->get(self::URL . '/messages/export')->assertOk();
    }
}
