<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicDonationResource;
use App\Models\Donation;
use App\Models\WebSetting;
use App\Services\Campaign\HomeService;
use App\Services\WebConfig\HeroCarouselService;
use App\Services\WebConfig\WebSettingStore;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection as BaseCollection;

class HomeController extends Controller
{
    public function __construct(private HomeService $home, private HeroCarouselService $hero, private WebSettingStore $settings)
    {
    }

    public function __invoke(Request $request): JsonResponse
    {
        $marquee = $this->home->marquee();

        return response()->json([
            'stats' => $this->home->stats(),
            'hero' => $this->hero->forVisitors(),
            'faqs' => $this->settings->get(WebSetting::FAQS),
            'marquee' => $marquee ? ['donations' => $this->present($marquee['donations'], $request)] + $marquee : null,
            'recent_donations' => $this->present($this->home->recentDonations(), $request),
        ]);
    }

    /** @param  Collection<int, Donation>  $donations */
    private function present(Collection $donations, Request $request): BaseCollection
    {
        return $donations->toBase()->map(fn (Donation $donation) =>
            (new PublicDonationResource($donation))->resolve($request)
            + ['campaign' => $donation->campaign->only(['title', 'slug'])]);
    }
}
