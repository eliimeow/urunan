<?php

namespace App\Http\Controllers\Api\Activity;

use App\Http\Controllers\Controller;
use App\Services\Activity\ActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ActivityController extends Controller
{
    /** `status` berisi jenis aktivitas, karena tab daftar di frontend selalu memakai nama itu. */
    public function index(Request $request, ActivityService $activities): JsonResponse
    {
        $data = $request->validate([
            'status' => ['nullable', Rule::in(ActivityService::TYPES)],
            'category' => ['nullable', 'integer'],
        ]);

        return response()->json($activities->listFor(
            $request->user(),
            $data['status'] ?? null,
            isset($data['category']) ? (int) $data['category'] : null,
            $this->searchFilter($request),
        ));
    }
}
