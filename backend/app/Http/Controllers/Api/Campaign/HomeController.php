<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicDonationResource;
use App\Models\Donation;
use App\Services\Campaign\HomeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomeController extends Controller
{
    public function __construct(private HomeService $home)
    {
    }

    public function __invoke(Request $request): JsonResponse
    {
        return response()->json([
            'stats' => $this->home->stats(),
            'spotlight' => $this->home->spotlight(),
            'recent_donations' => $this->home->recentDonations()->map(fn (Donation $donation) =>
                (new PublicDonationResource($donation))->resolve($request)
                + ['campaign' => $donation->campaign->only(['title', 'slug'])]),
        ]);
    }
}
