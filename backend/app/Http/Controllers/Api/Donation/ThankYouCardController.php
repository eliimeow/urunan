<?php

namespace App\Http\Controllers\Api\Donation;

use App\Http\Controllers\Controller;
use App\Services\Donation\DonationService;
use App\Services\Donation\ThankYouCardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ThankYouCardController extends Controller
{
    public function __construct(private ThankYouCardService $cards)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->cards->listFor($request->user()));
    }

    public function show(DonationService $donations, string $orderId): JsonResponse
    {
        $donation = $donations->findByOrderId($orderId);
        $this->authorize('viewCard', $donation);

        return response()->json(['card' => $this->cards->forDonation($donation)]);
    }
}
