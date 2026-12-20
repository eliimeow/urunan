<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreReportRequest;
use App\Models\Campaign;
use App\Services\Campaign\CampaignService;
use App\Services\Campaign\ReportService;
use Illuminate\Http\JsonResponse;

class ReportController extends Controller
{
    public function __construct(private CampaignService $campaigns, private ReportService $reports)
    {
    }

    public function store(StoreReportRequest $request, Campaign $campaign): JsonResponse
    {
        // Guard disebut langsung: route ini publik, jadi $request->user() selalu kosong walau pelapornya sudah masuk
        $reporter = $request->user('sanctum');
        $this->campaigns->ensureVisible($campaign, $reporter);

        return response()->json([
            'message' => 'Laporan berhasil dikirim dan akan ditinjau oleh admin.',
            'report' => $this->reports->create($campaign, $request->validated(), $reporter),
        ], 201);
    }
}
