<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Campaign\FundraiserService;
use Illuminate\Http\JsonResponse;

class FundraiserController extends Controller
{
    public function show(User $user, FundraiserService $fundraisers): JsonResponse
    {
        return response()->json($fundraisers->profile($user));
    }
}
