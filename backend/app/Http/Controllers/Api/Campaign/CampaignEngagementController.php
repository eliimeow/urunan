<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\ReactToCampaignRequest;
use App\Models\Campaign;
use App\Services\Campaign\CampaignEngagementService;
use App\Services\Campaign\CampaignService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignEngagementController extends Controller
{
    public function __construct(
        private CampaignService $campaigns,
        private CampaignEngagementService $engagement,
    ) {
    }

    public function view(Request $request, Campaign $campaign): JsonResponse
    {
        $this->campaigns->ensureVisible($campaign, $request->user('sanctum'));

        return response()->json([
            'views_count' => $this->engagement->recordView($campaign, $request->ip() . '|' . $request->userAgent()),
        ]);
    }

    public function react(ReactToCampaignRequest $request, Campaign $campaign): JsonResponse
    {
        $user = $request->user();
        $this->campaigns->ensureVisible($campaign, $user);
        $this->engagement->react($campaign, $user, $request->validated()['type']);

        return response()->json($this->engagement->summary($campaign, $user));
    }
}
