<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreCampaignExpenseRequest;
use App\Models\Campaign;
use App\Models\CampaignExpense;
use App\Services\Campaign\CampaignService;
use App\Services\Campaign\FundUsageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FundUsageController extends Controller
{
    public function __construct(private FundUsageService $funds)
    {
    }

    public function show(Request $request, Campaign $campaign, CampaignService $campaigns): JsonResponse
    {
        $campaigns->ensureVisible($campaign, $request->user('sanctum'));

        return response()->json($this->funds->summary($campaign));
    }

    public function store(StoreCampaignExpenseRequest $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validated();
        $data['amount'] = (int) $data['amount'];

        return response()->json([
            'message' => 'Pemakaian dana berhasil dicatat.',
            'expense' => $this->funds->addExpense($campaign, $data, $request->file('receipt')),
        ], 201);
    }

    public function destroy(Campaign $campaign, CampaignExpense $expense): JsonResponse
    {
        $this->authorize('editContent', $campaign);
        abort_unless($expense->campaign_id === $campaign->id, 404);
        $this->funds->deleteExpense($expense);

        return response()->json(['message' => 'Catatan pemakaian dana dihapus.']);
    }
}
