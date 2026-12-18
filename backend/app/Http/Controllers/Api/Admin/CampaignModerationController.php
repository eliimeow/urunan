<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewCampaignRequest;
use App\Models\Campaign;
use App\Services\Campaign\CampaignModerationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CampaignModerationController extends Controller
{
    public function __construct(private CampaignModerationService $moderation)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->paginated('campaigns', $this->moderation->list($this->statusFilter($request), $this->categoryId($request), $this->searchFilter($request)));
    }

    public function export(Request $request): StreamedResponse
    {
        return $this->moderation->export($this->statusFilter($request), $this->categoryId($request), $this->searchFilter($request));
    }

    private function categoryId(Request $request): ?int
    {
        $request->validate(['category_id' => ['nullable', 'integer']]);

        return $request->filled('category_id') ? $request->integer('category_id') : null;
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
