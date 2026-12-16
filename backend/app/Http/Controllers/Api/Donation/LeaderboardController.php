<?php

namespace App\Http\Controllers\Api\Donation;

use App\Http\Controllers\Controller;
use App\Services\Donation\LeaderboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeaderboardController extends Controller
{
    public function __construct(private LeaderboardService $leaderboard)
    {
    }

    public function index(Request $request): JsonResponse
    {
        if ($request->string('period', 'all')->toString() === 'month') {
            return response()->json(['period' => 'month', 'leaderboard' => $this->leaderboard->currentMonth()]);
        }

        return response()->json(['period' => 'all', 'leaderboard' => $this->leaderboard->allTime()]);
    }
}
