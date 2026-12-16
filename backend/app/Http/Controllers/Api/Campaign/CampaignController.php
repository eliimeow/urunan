<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicDonationResource;
use App\Services\Campaign\CampaignService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Halaman kampanye publik. */
class CampaignController extends Controller
{
    public function __construct(private CampaignService $campaigns)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->campaigns->browse(
            $this->filter($request, 'category'),
            $this->filter($request, 'search'),
            $request->boolean('featured')
        ));
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        // Route ini publik, jadi pengguna dibaca dari token bila ada
        $campaign = $this->campaigns->findVisibleBySlug($slug, $request->user('sanctum'));

        return response()->json([
            'campaign' => $campaign,
            'recent_donations' => PublicDonationResource::collection($this->campaigns->recentDonations($campaign)),
        ]);
    }
}
