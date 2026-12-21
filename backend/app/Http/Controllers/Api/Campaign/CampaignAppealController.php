<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\StoreAppealRequest;
use App\Models\Campaign;
use App\Services\Campaign\CampaignSuspensionService;
use Illuminate\Http\JsonResponse;

/** Banding pemilik atas kampanyenya yang disuspend. */
class CampaignAppealController extends Controller
{
    public function __construct(private CampaignSuspensionService $suspensions)
    {
    }

    public function store(StoreAppealRequest $request, Campaign $campaign): JsonResponse
    {
        $this->authorize('appeal', $campaign);
        $this->suspensions->submitAppeal($campaign, $request->user(), $request->validated('message'), $request->validated('attachments', []));

        return response()->json(['message' => 'Banding berhasil diajukan. Admin akan meninjaunya.'], 201);
    }

    public function destroy(Campaign $campaign): JsonResponse
    {
        $this->authorize('appeal', $campaign);
        $this->suspensions->withdrawAppeal($campaign);

        return response()->json(['message' => 'Banding berhasil ditarik.']);
    }
}
