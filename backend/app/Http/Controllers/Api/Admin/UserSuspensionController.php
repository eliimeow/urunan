<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SuspendUserRequest;
use App\Models\User;
use App\Services\Admin\SuspensionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserSuspensionController extends Controller
{
    public function __construct(private SuspensionService $suspensions)
    {
    }

    public function suspend(SuspendUserRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();
        $suspension = $this->suspensions->suspend($request->user(), $user, $data['tag'], $data['reason'], (bool) ($data['is_permanent'] ?? false));

        return response()->json(['message' => 'Pengguna berhasil disuspend.', 'suspension' => $suspension]);
    }

    public function unsuspend(Request $request, User $user): JsonResponse
    {
        $this->suspensions->lift($request->user(), $user);

        return response()->json(['message' => 'Suspend pengguna berhasil dicabut.']);
    }
}
