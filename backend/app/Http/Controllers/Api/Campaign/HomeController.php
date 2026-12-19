<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicDonationResource;
use App\Models\Donation;
use App\Models\WebSetting;
use App\Services\Campaign\HomeService;
use App\Services\WebConfig\HeroCarouselService;
use App\Services\WebConfig\WebSettingStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomeController extends Controller
{
    public function __construct(private HomeService $home, private HeroCarouselService $hero, private WebSettingStore $settings)
    {
    }

    public function __invoke(Request $request): JsonResponse
    {
        return response()->json([
            'stats' => $this->home->stats(),
            'hero' => $this->hero->forVisitors(),
            'faqs' => $this->settings->get(WebSetting::FAQS),
            'recent_donations' => $this->home->recentDonations()->map(fn (Donation $donation) =>
                (new PublicDonationResource($donation))->resolve($request)
                + ['campaign' => $donation->campaign->only(['title', 'slug'])]),
        ]);
    }
}
