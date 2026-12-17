<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicDonationResource;
use App\Models\Campaign;
use App\Models\Donation;
use App\Services\Campaign\CampaignEngagementService;
use App\Services\Campaign\CampaignService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Halaman kampanye publik. */
class CampaignController extends Controller
{
    public function __construct(
        private CampaignService $campaigns,
        private CampaignEngagementService $engagement,
    ) {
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
        $viewer = $request->user('sanctum');
        $campaign = $this->campaigns->findVisibleBySlug($slug, $viewer);

        return response()->json([
            'campaign' => $campaign,
            'engagement' => $this->engagement->summary($campaign, $viewer),
        ]);
    }

    public function donations(Request $request, Campaign $campaign): JsonResponse
    {
        $this->campaigns->ensureVisible($campaign, $request->user('sanctum'));

        return response()->json(
            $this->campaigns->paidDonations($campaign, $request->query('sort') === 'largest')
                ->through(fn (Donation $donation) => (new PublicDonationResource($donation))->resolve($request))
        );
    }
}
