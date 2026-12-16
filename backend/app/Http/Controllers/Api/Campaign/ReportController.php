<?php

namespace App\Http\Controllers\Api\Campaign;

use App\Http\Controllers\Controller;
use App\Http\Requests\Campaign\StoreReportRequest;
use App\Models\Campaign;
use App\Services\Campaign\ReportService;
use Illuminate\Http\JsonResponse;

class ReportController extends Controller
{
    public function __construct(private ReportService $reports)
    {
    }

    public function store(StoreReportRequest $request, Campaign $campaign): JsonResponse
    {
        return response()->json([
            'message' => 'Laporan berhasil dikirim dan akan ditinjau oleh admin.',
            'report' => $this->reports->create($campaign, $request->validated(), $request->user()),
        ], 201);
    }
}
