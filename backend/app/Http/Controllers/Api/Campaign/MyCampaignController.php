<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreCampaignRequest;
use App\Http\Requests\Campaign\UpdateCampaignRequest;
use App\Models\Campaign;
use App\Services\Campaign\CampaignQuota;
use App\Services\Campaign\CampaignService;
use App\Services\Campaign\CampaignStatsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Pengelolaan kampanye oleh penggalang dana. */
class MyCampaignController extends Controller
{
    public function __construct(private CampaignService $campaigns, private CampaignQuota $quota)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'campaigns' => $this->campaigns->ownedBy($request->user()),
            'active_count' => $this->quota->activeCount($request->user()->id),
            'active_limit' => CampaignQuota::MAX_ACTIVE,
        ]);
    }

    /** Kampanye yang sudah tidak berjalan; `status` memakai nilai CampaignService::HISTORY_STATUSES. */
    public function history(Request $request): JsonResponse
    {
        return response()->json($this->campaigns->historyOf($request->user(), $this->statusFilter($request), $this->searchFilter($request)));
    }

    public function exportHistory(Request $request): StreamedResponse
    {
        return $this->campaigns->exportHistoryOf($request->user(), $this->statusFilter($request), $this->searchFilter($request));
    }

    public function show(Campaign $campaign): JsonResponse
    {
        $this->authorize('manage', $campaign);

        return response()->json(['campaign' => $this->campaigns->manageDetail($campaign)]);
    }

    public function stats(Request $request, Campaign $campaign, CampaignStatsService $stats): JsonResponse
    {
        $this->authorize('manage', $campaign);
        $data = $request->validate(['days' => ['nullable', 'integer', Rule::in(array_keys(CampaignStatsService::RANGES))]]);

        return response()->json($stats->summary($campaign, (int) ($data['days'] ?? 30)));
    }

    public function store(StoreCampaignRequest $request): JsonResponse
    {
        $campaign = $this->campaigns->create(
            $request->user(),
            $request->validated(),
            $request->file('cover_image'),
            $request->validated('documents', []),
            $request->submitsForReview()
        );

        return response()->json([
            'message' => 'Kampanye berhasil dibuat.',
            'campaign' => $campaign,
        ], 201);
    }

    public function update(UpdateCampaignRequest $request, Campaign $campaign): JsonResponse
    {
        return response()->json([
            'message' => 'Kampanye berhasil diperbarui.',
            'campaign' => $this->campaigns->update($campaign, $request->validated(), $request->file('cover_image')),
        ]);
    }

    public function submitForReview(Campaign $campaign): JsonResponse
    {
        $this->authorize('submitForReview', $campaign);

        return response()->json([
            'message' => 'Kampanye diajukan untuk ditinjau admin.',
            'campaign' => $this->campaigns->submitForReview($campaign),
        ]);
    }
}
