<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewAppealRequest;
use App\Models\SuspensionAppeal;
use App\Services\Admin\AppealService;
use App\Services\Support\AppealAttachments;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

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
        return $this->paginated('appeals', $this->appeals->list($this->statusFilter($request), $this->filter($request, 'tag'), $this->searchFilter($request)));
    }

    public function export(Request $request): StreamedResponse
    {
        return $this->appeals->export($this->statusFilter($request), $this->filter($request, 'tag'), $this->searchFilter($request));
    }

    public function attachment(SuspensionAppeal $appeal, string $file, AppealAttachments $attachments): Response
    {
        return $attachments->response($appeal, $file);
    }

    public function review(ReviewAppealRequest $request, SuspensionAppeal $appeal): JsonResponse
    {
        $data = $request->validated();
        $reviewed = $this->appeals->review($request->user(), $appeal, $data['action'], $data['response'] ?? null);

        return response()->json(['message' => self::MESSAGES[$data['action']], 'appeal' => $reviewed]);
    }
}
