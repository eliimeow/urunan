<?php

namespace App\Http\Controllers\Api\Donation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Donation\MidtransNotificationRequest;
use App\Services\Donation\PaymentStatusService;
use Illuminate\Http\JsonResponse;

class MidtransWebhookController extends Controller
{
    public function __construct(private PaymentStatusService $payments)
    {
    }

    public function __invoke(MidtransNotificationRequest $request): JsonResponse
    {
        $this->payments->handleNotification($request->all());

        return response()->json(['status' => 'ok']);
    }
}
