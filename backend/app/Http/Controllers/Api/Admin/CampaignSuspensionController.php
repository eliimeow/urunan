<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewAppealRequest;
use App\Http\Requests\Admin\SuspendCampaignRequest;
use App\Models\Campaign;
use App\Models\CampaignAppeal;
use App\Models\SuspensionAppeal;
use App\Services\Campaign\CampaignSuspensionService;
use App\Services\Support\AppealAttachments;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CampaignSuspensionController extends Controller
{
    private const REVIEW_MESSAGES = [
        SuspensionAppeal::ACTION_APPROVE => 'Banding disetujui dan kampanye aktif kembali.',
        SuspensionAppeal::ACTION_REJECT => 'Banding ditolak. Pemilik dapat mengajukan lagi setelah 7 hari.',
        SuspensionAppeal::ACTION_PERMANENT => 'Suspend kampanye dijadikan permanen.',
    ];

    public function __construct(private CampaignSuspensionService $suspensions)
    {
    }

    public function suspend(SuspendCampaignRequest $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'message' => 'Kampanye berhasil disuspend.',
            'suspension' => $this->suspensions->suspend($campaign, $request->user(), $data['tag'], $data['reason']),
        ]);
    }

    public function unsuspend(Request $request, Campaign $campaign): JsonResponse
    {
        $this->suspensions->lift($campaign, $request->user());

        return response()->json(['message' => 'Suspend kampanye berhasil dicabut.']);
    }

    public function appeals(Request $request): JsonResponse
    {
        return $this->paginated('appeals', $this->suspensions->listAppeals($this->statusFilter($request), $this->filter($request, 'tag'), $this->searchFilter($request)));
    }

    public function exportAppeals(Request $request): StreamedResponse
    {
        return $this->suspensions->exportAppeals($this->statusFilter($request), $this->filter($request, 'tag'), $this->searchFilter($request));
    }

    public function appealAttachment(CampaignAppeal $appeal, string $file, AppealAttachments $attachments): Response
    {
        return $attachments->response($appeal, $file);
    }

    public function reviewAppeal(ReviewAppealRequest $request, CampaignAppeal $appeal): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'message' => self::REVIEW_MESSAGES[$data['action']],
            'appeal' => $this->suspensions->reviewAppeal($appeal, $request->user(), $data['action'], $data['response'] ?? null),
        ]);
    }
}
