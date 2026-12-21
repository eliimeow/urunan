<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreCampaignUpdateRequest;
use App\Models\Campaign;
use App\Models\CampaignUpdate;
use App\Services\Campaign\CampaignService;
use Illuminate\Http\JsonResponse;

class CampaignUpdateController extends Controller
{
    public function __construct(private CampaignService $campaigns)
    {
    }

    public function store(StoreCampaignUpdateRequest $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'message' => 'Kabar terbaru berhasil dipublikasikan.',
            'update' => $this->campaigns->addUpdate($campaign, $data['title'], $data['content'], $data['image'] ?? null),
        ], 201);
    }

    public function update(StoreCampaignUpdateRequest $request, Campaign $campaign, CampaignUpdate $update): JsonResponse
    {
        abort_unless($update->campaign_id === $campaign->id, 404);
        $data = $request->validated();

        return response()->json([
            'message' => 'Kabar berhasil diperbarui.',
            'update' => $this->campaigns->editUpdate($update, $data['title'], $data['content']),
        ]);
    }

    public function destroy(Campaign $campaign, CampaignUpdate $update): JsonResponse
    {
        $this->authorize('editContent', $campaign);
        abort_unless($update->campaign_id === $campaign->id, 404);
        $this->campaigns->deleteUpdate($update);

        return response()->json(['message' => 'Kabar berhasil dihapus.']);
    }
}
