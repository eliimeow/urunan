<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreCampaignImagesRequest;
use App\Models\Campaign;
use App\Models\CampaignImage;
use App\Services\Campaign\CampaignImageService;
use Illuminate\Http\JsonResponse;

class CampaignImageController extends Controller
{
    public function __construct(private CampaignImageService $images)
    {
    }

    public function store(StoreCampaignImagesRequest $request, Campaign $campaign): JsonResponse
    {
        $this->images->add($campaign, $request->file('images'));

        return response()->json([
            'message' => 'Foto kampanye berhasil diunggah.',
            'images' => $campaign->images()->get(),
        ], 201);
    }

    public function destroy(Campaign $campaign, CampaignImage $image): JsonResponse
    {
        $this->authorize('editContent', $campaign);
        abort_unless($image->campaign_id === $campaign->id, 404);
        $this->images->delete($campaign, $image);

        return response()->json(['message' => 'Foto kampanye berhasil dihapus.']);
    }
}
