<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\User;
use App\Services\Admin\UserManagementService;
use App\Services\Donation\TierService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class UserController extends Controller
{
    public function __construct(private UserManagementService $users, private TierService $tiers)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->paginated('users', $this->users->list(...$this->filters($request)));
    }

    public function export(Request $request): StreamedResponse
    {
        return $this->users->export(...$this->filters($request));
    }

    /** @return array<int, string|null>  Pencarian, peran, status, dan tier */
    private function filters(Request $request): array
    {
        $request->validate([
            'role' => ['nullable', 'in:' . implode(',', User::ROLES)],
            'status' => ['nullable', 'in:active,inactive'],
            'tier' => ['nullable', 'in:' . $this->tiers->all()->implode('key', ',')],
        ]);

        return [
            $this->searchFilter($request),
            $this->filter($request, 'role'),
            $this->filter($request, 'status'),
            $this->filter($request, 'tier'),
        ];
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
