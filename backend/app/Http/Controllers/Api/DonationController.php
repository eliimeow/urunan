<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Donation;
use App\Models\MidtransNotification;
use App\Services\MidtransService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Throwable;

class DonationController extends Controller
{
    public function __construct(private MidtransService $midtrans)
    {
    }

    public function store(Request $request, Campaign $campaign): JsonResponse
    {
        if ($campaign->status !== 'active') {
            return response()->json(['message' => 'Kampanye ini sedang tidak aktif menerima donasi.'], 422);
        }

        if ($campaign->deadline_at->isPast()) {
            return response()->json(['message' => 'Batas waktu kampanye telah berakhir.'], 422);
        }

        $validated = $request->validate([
            'amount' => ['required', 'integer', 'min:1000', 'max:1000000000'],
            'is_anonymous' => ['sometimes', 'boolean'],
            'message' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $request->user();
        $orderId = 'URN-' . now()->format('YmdHis') . '-' . strtoupper(Str::random(6));

        $donation = Donation::create([
            'order_id' => $orderId,
            'campaign_id' => $campaign->id,
            'user_id' => $user->id,
            'is_anonymous' => (bool) ($validated['is_anonymous'] ?? false),
            'message' => $validated['message'] ?? null,
            'amount' => $validated['amount'],
            'status' => 'pending',
            'expired_at' => now()->addHours(24),
        ]);

        $frontendUrl = rtrim(env('FRONTEND_URL', 'http://localhost:3000'), '/');

        $payload = [
            'transaction_details' => [
                'order_id' => $orderId,
                'gross_amount' => $donation->amount,
            ],
            'item_details' => [
                [
                    'id' => 'CMP-' . $campaign->id,
                    'price' => $donation->amount,
                    'quantity' => 1,
                    'name' => Str::limit($campaign->title, 48, ''),
                ],
            ],
            'customer_details' => [
                'first_name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone ?? '',
            ],
            'callbacks' => [
                'finish' => "{$frontendUrl}/donations/{$orderId}",
            ],
        ];

        try {
            $snap = $this->midtrans->createSnapTransaction($payload);
            $donation->update([
                'snap_token' => $snap['token'],
                'snap_redirect_url' => $snap['redirect_url'] ?? null,
            ]);
        } catch (Throwable $e) {
            $donation->update(['status' => 'failed']);

            return response()->json([
                'message' => $e->getMessage(),
                'order_id' => $orderId,
            ], 502);
        }

        return response()->json([
            'donation' => $donation->fresh(),
            'snap_token' => $donation->snap_token,
            'snap_redirect_url' => $donation->snap_redirect_url,
            'client_key' => config('midtrans.client_key'),
            'snap_js_url' => config('midtrans.snap_js_url'),
        ], 201);
    }

    public function myDonations(Request $request): JsonResponse
    {
        $donations = Donation::with(['campaign:id,title,slug,cover_image,status'])
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->paginate(15);

        return response()->json($donations);
    }

    public function show(Request $request, string $orderId): JsonResponse
    {
        $donation = Donation::with(['campaign:id,title,slug,cover_image'])
            ->where('order_id', $orderId)
            ->firstOrFail();

        if ($donation->user_id !== $request->user()->id && !$request->user()->isAdmin()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        if ($donation->status === 'pending' && $request->boolean('refresh')) {
            $statusPayload = $this->midtrans->getTransactionStatus($donation->order_id);
            if ($statusPayload) {
                $donation = $this->midtrans->syncDonationStatus($donation, $statusPayload)
                    ->load(['campaign:id,title,slug,cover_image']);
            }
        }

        return response()->json([
            'donation' => $donation,
            'client_key' => config('midtrans.client_key'),
            'snap_js_url' => config('midtrans.snap_js_url'),
        ]);
    }

    public function webhook(Request $request): JsonResponse
    {
        $payload = $request->all();
        $orderId = (string) ($payload['order_id'] ?? '');
        $signatureValid = $this->midtrans->verifySignature($payload);

        $log = MidtransNotification::create([
            'order_id' => $orderId ?: 'UNKNOWN',
            'transaction_status' => $payload['transaction_status'] ?? null,
            'status_code' => isset($payload['status_code']) ? (string) $payload['status_code'] : null,
            'gross_amount' => isset($payload['gross_amount']) ? (string) $payload['gross_amount'] : null,
            'signature_valid' => $signatureValid,
            'payload' => $payload,
            'created_at' => now(),
        ]);

        if (!$signatureValid) {
            return response()->json(['message' => 'Invalid signature.'], 400);
        }

        $donation = Donation::where('order_id', $orderId)->first();
        if (!$donation) {
            return response()->json(['message' => 'Order not found.'], 404);
        }

        $this->midtrans->syncDonationStatus($donation, $payload);
        $log->update(['processed_at' => now()]);

        return response()->json(['status' => 'ok']);
    }
}
