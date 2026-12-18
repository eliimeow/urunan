<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewCampaignRequest;
use App\Models\Campaign;
use App\Services\Campaign\CampaignModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CampaignModerationController extends Controller
{
    public function __construct(private CampaignModerationService $moderation)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->paginated('campaigns', $this->moderation->list($this->statusFilter($request)));
    }

    public function show(Campaign $campaign): JsonResponse
    {
        return response()->json(['campaign' => $this->moderation->detail($campaign)]);
    }

    public function review(ReviewCampaignRequest $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'message' => 'Status kampanye berhasil diperbarui.',
            'campaign' => $this->moderation->review(
                $campaign,
                $request->user(),
                $data['action'],
                $data['rejection_reason'] ?? null
            ),
        ]);
    }
}
