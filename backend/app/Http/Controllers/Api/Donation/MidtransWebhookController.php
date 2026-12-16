<?php

namespace App\Http\Controllers\Api\Donation;

use App\Http\Controllers\Controller;
use App\Services\Donation\PaymentStatusService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MidtransWebhookController extends Controller
{
    public function __construct(private PaymentStatusService $payments)
    {
    }

    public function __invoke(Request $request): JsonResponse
    {
        $this->payments->handleNotification($request->all());

        return response()->json(['status' => 'ok']);
    }
}
