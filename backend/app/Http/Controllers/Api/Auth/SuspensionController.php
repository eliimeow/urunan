<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\StoreAppealRequest;
use App\Services\Admin\AppealService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Halaman untuk akun yang disuspend; hanya bisa diakses dengan token banding. */
class SuspensionController extends Controller
{
    public function __construct(private AppealService $appeals)
    {
    }

    public function show(Request $request): JsonResponse
    {
        return response()->json($this->appeals->viewFor($request->user()));
    }

    public function store(StoreAppealRequest $request): JsonResponse
    {
        $this->appeals->submit($request->user(), $request->validated('message'), $request->validated('attachments', []));

        return response()->json(['message' => 'Banding berhasil diajukan. Admin akan meninjaunya.'] + $this->appeals->viewFor($request->user()), 201);
    }

    public function destroy(Request $request, int $appeal): JsonResponse
    {
        $this->appeals->withdraw($request->user(), $appeal);

        return response()->json(['message' => 'Banding berhasil ditarik.'] + $this->appeals->viewFor($request->user()));
    }
}
