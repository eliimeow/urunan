<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewAppealRequest;
use App\Models\SuspensionAppeal;
use App\Services\Admin\AppealService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AppealController extends Controller
{
    private const MESSAGES = [
        SuspensionAppeal::ACTION_APPROVE => 'Banding disetujui dan akun diaktifkan kembali.',
        SuspensionAppeal::ACTION_REJECT => 'Banding ditolak. Pengguna dapat mengajukan lagi setelah 7 hari.',
        SuspensionAppeal::ACTION_PERMANENT => 'Suspend dijadikan permanen. Pengguna tidak dapat mengajukan banding lagi.',
    ];

    public function __construct(private AppealService $appeals)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $request->validate(['status' => ['nullable', 'in:pending,approved,rejected,permanent']]);

        return $this->paginated('appeals', $this->appeals->list($this->filter($request, 'status')));
    }

    public function review(ReviewAppealRequest $request, SuspensionAppeal $appeal): JsonResponse
    {
        $data = $request->validated();
        $reviewed = $this->appeals->review($request->user(), $appeal, $data['action'], $data['response'] ?? null);

        return response()->json(['message' => self::MESSAGES[$data['action']], 'appeal' => $reviewed]);
    }
}
