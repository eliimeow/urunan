<?php

namespace Tests\Feature;

use App\Models\Campaign;
use App\Models\CampaignExpense;
use App\Models\Disbursement;
use App\Models\StoredFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\CreatesDomainData;
use Tests\TestCase;

class FundUsageTest extends TestCase
{
    use CreatesDomainData, RefreshDatabase;

    private User $owner;
    private Campaign $campaign;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = $this->verifiedStudent();
        $this->campaign = $this->makeCampaign($this->owner, ['collected_amount' => 300000]);
        foreach (['processed' => 100000, 'pending' => 50000, 'failed' => 70000] as $status => $amount) {
            Disbursement::create([
                'campaign_id' => $this->campaign->id, 'amount' => $amount, 'platform_fee' => 0, 'bank_name' => 'BCA',
                'account_number' => '1234567890', 'account_holder' => 'Pemilik Rekening', 'status' => $status,
                'note' => 'Catatan internal', 'proof_path' => '/api/files/bukti', 'processed_at' => now(),
            ]);
        }
    }

    private function record(array $data = []): TestResponse
    {
        return $this->post("/api/campaigns/{$this->campaign->id}/expenses", $data + [
            'title' => 'Obat', 'amount' => 60000, 'spent_on' => now()->toDateString(),
        ], ['Accept' => 'application/json']);
    }

    public function test_public_summary_hides_bank_details(): void
    {
        $response = $this->getJson("/api/campaigns/{$this->campaign->id}/funds")->assertOk()
            ->assertJsonPath('collected', 300000)
            ->assertJsonPath('disbursed', 100000)
            ->assertJsonPath('used', 0)
            ->assertJsonCount(1, 'disbursements');

        $this->assertSame(['id', 'amount', 'processed_at'], array_keys($response->json('disbursements.0')));
    }

    public function test_owner_records_spending_up_to_what_was_disbursed(): void
    {
        $this->actingAsUser($this->owner);
        $this->record(['receipt' => $this->fakeImage()])->assertCreated();
        $this->assertGreaterThanOrEqual(400, $this->record(['amount' => 40001])->status());
        $this->record(['amount' => 40000])->assertCreated();
        $this->assertGreaterThanOrEqual(400, $this->record(['amount' => 1])->status());

        $this->getJson("/api/campaigns/{$this->campaign->id}/funds")
            ->assertJsonPath('used', 100000)
            ->assertJsonPath('expenses.0.spent_on', now()->toDateString());
    }

    public function test_spending_is_validated(): void
    {
        $this->actingAsUser($this->owner);
        $this->record(['spent_on' => now()->addDay()->toDateString()])->assertJsonValidationErrors('spent_on');
        $this->record(['amount' => 0])->assertJsonValidationErrors('amount');
        $this->record(['title' => ''])->assertJsonValidationErrors('title');
    }

    public function test_deleting_spending_removes_its_receipt(): void
    {
        $this->actingAsUser($this->owner);
        $this->record(['receipt' => $this->fakeImage()])->assertCreated();
        $this->assertSame(1, StoredFile::count());
        $expense = CampaignExpense::first();
        $other = $this->makeCampaign($this->owner);

        $this->deleteJson("/api/campaigns/{$other->id}/expenses/{$expense->id}")->assertNotFound();
        $this->deleteJson("/api/campaigns/{$this->campaign->id}/expenses/abc")->assertNotFound();
        $this->deleteJson("/api/campaigns/{$this->campaign->id}/expenses/{$expense->id}")->assertOk();
        $this->assertSame([0, 0], [CampaignExpense::count(), StoredFile::count()]);
    }

    public function test_only_the_owner_can_write_and_not_while_suspended(): void
    {
        $this->actingAsUser($this->verifiedStudent());
        $this->record()->assertForbidden();

        $this->campaign->update(['status' => 'suspended']);
        $this->getJson("/api/campaigns/{$this->campaign->id}/funds")->assertNotFound();
        $this->actingAsUser($this->owner);
        $this->record()->assertForbidden();
    }
}
