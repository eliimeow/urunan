<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreCampaignUpdateRequest;
use App\Models\Campaign;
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
}
