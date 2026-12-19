<?php

namespace App\Http\Controllers\Api\Donation;

use App\Http\Controllers\Controller;
use App\Services\Donation\TierService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TierController extends Controller
{
    public function __construct(private TierService $tiers)
    {
    }

    public function index(): JsonResponse
    {
        return response()->json(['tiers' => $this->tiers->all()]);
    }

    public function mine(Request $request): JsonResponse
    {
        return response()->json($this->tiers->progressOf($request->user()));
    }
}
