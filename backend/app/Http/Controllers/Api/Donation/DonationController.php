<?php

namespace App\Http\Controllers\Api\Donation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Donation\StoreDonationRequest;
use App\Models\Campaign;
use App\Services\Donation\DonationService;
use App\Services\Donation\TierService;
use App\Services\Midtrans\MidtransClient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DonationController extends Controller
{
    public function __construct(private DonationService $donations, private MidtransClient $midtrans)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return response()->json($this->donations->historyOf($request->user(), $this->statusFilter($request), $this->searchFilter($request)));
    }

    /** Donasi yang menahan donasi baru; null bila pengguna boleh berdonasi. */
    public function pending(Request $request): JsonResponse
    {
        return response()->json(['donation' => $this->donations->pendingOf($request->user())]);
    }

    public function cancel(string $orderId): JsonResponse
    {
        $donation = $this->donations->findByOrderId($orderId);
        $this->authorize('cancel', $donation);

        return response()->json([
            'message' => 'Donasi dibatalkan.',
            'donation' => $this->donations->cancel($donation),
        ]);
    }

    public function impact(Request $request): JsonResponse
    {
        return response()->json(['impact' => $this->donations->impactOf($request->user())]);
    }

    public function export(Request $request): StreamedResponse
    {
        return $this->donations->exportOf($request->user(), $this->statusFilter($request), $this->searchFilter($request));
    }

    public function store(StoreDonationRequest $request, Campaign $campaign): JsonResponse
    {
        $donation = $this->donations->donate($campaign, $request->user(), $request->validated());

        return response()->json([
            'donation' => $donation,
            'snap_token' => $donation->snap_token,
            'snap_redirect_url' => $donation->snap_redirect_url,
        ] + $this->midtrans->browserConfig(), 201);
    }

    public function show(Request $request, TierService $tiers, string $orderId): JsonResponse
    {
        $donation = $this->donations->findByOrderId($orderId);
        $this->authorize('view', $donation);

        if ($request->boolean('refresh')) {
            $donation = $this->donations->refreshStatus($donation);
        }

        return response()->json([
            'donation' => $donation,
            // Ucapan naik tier hanya untuk donaturnya, bukan admin yang membuka donasi itu
            'tier_change' => $donation->user_id === $request->user()->id ? $tiers->changeFrom($donation) : null,
        ] + $this->midtrans->browserConfig());
    }
}
