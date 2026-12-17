<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\User;
use App\Services\Admin\UserManagementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function __construct(private UserManagementService $users)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'role' => ['nullable', 'in:' . implode(',', User::ROLES)],
            'status' => ['nullable', 'in:active,inactive'],
        ]);

        return $this->paginated('users', $this->users->list(
            $this->filter($request, 'q'),
            $this->filter($request, 'role'),
            $this->filter($request, 'status'),
        ));
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        return response()->json([
            'message' => 'Pengguna berhasil dibuat.',
            'user' => $this->users->create($request->user(), $request->validated()),
        ], 201);
    }

    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        return response()->json([
            'message' => 'Pengguna berhasil diperbarui.',
            'user' => $this->users->update($request->user(), $user, $request->validated()),
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        $this->users->delete($request->user(), $user);

        return response()->json(['message' => 'Pengguna berhasil dihapus.']);
    }
}
