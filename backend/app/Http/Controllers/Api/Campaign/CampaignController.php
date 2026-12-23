<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicDonationResource;
use App\Models\Campaign;
use App\Models\Donation;
use App\Services\Campaign\CampaignEngagementService;
use App\Services\Campaign\CampaignService;
use App\Services\Campaign\SavedCampaignService;
use App\Services\Donation\TierService;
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

    public function show(Request $request, string $slug, SavedCampaignService $saves): JsonResponse
    {
        // Route ini publik, jadi pengguna dibaca dari token bila ada
        $viewer = $request->user('sanctum');
        $campaign = $this->campaigns->findVisibleBySlug($slug, $viewer);

        return response()->json([
            'campaign' => $campaign,
            'engagement' => $this->engagement->summary($campaign, $viewer),
            'is_saved' => $saves->isSaved($campaign, $viewer),
        ]);
    }

    public function donations(Request $request, Campaign $campaign, TierService $tiers): JsonResponse
    {
        $this->campaigns->ensureVisible($campaign, $request->user('sanctum'));

        $page = $this->campaigns->paidDonations($campaign, $request->query('sort') === 'largest');
        $donorTiers = $tiers->publicFor($page->pluck('user_id'));

        // Tier tidak ditaruh di PublicDonationResource, karena marquee memakainya juga dan tidak menampilkan tier
        return response()->json($page->through(fn (Donation $donation) => (new PublicDonationResource($donation))->resolve($request) + [
            'tier' => $donation->isNameHidden() ? null : $donorTiers->get($donation->user_id),
        ]));
    }
}
