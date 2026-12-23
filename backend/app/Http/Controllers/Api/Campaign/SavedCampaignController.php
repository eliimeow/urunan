<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Services\Campaign\CampaignService;
use App\Services\Campaign\SavedCampaignService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SavedCampaignController extends Controller
{
    public function __construct(private SavedCampaignService $saves)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->saves->listFor($request->user()));
    }

    public function update(Request $request, Campaign $campaign, CampaignService $campaigns): JsonResponse
    {
        $campaigns->ensureVisible($campaign, $request->user());
        $saved = $request->validate(['saved' => ['required', 'boolean']])['saved'];
        $this->saves->setSaved($campaign, $request->user(), (bool) $saved);

        return response()->json([
            'message' => $saved ? 'Kampanye disimpan di dashboard Anda.' : 'Kampanye dihapus dari simpanan.',
            'is_saved' => (bool) $saved,
        ]);
    }
}
