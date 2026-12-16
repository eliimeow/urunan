<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\HandleReportRequest;
use App\Models\Report;
use App\Services\Campaign\ReportService;
use Illuminate\Http\JsonResponse;

class ReportController extends Controller
{
    public function __construct(private ReportService $reports)
    {
    }

    public function index(): JsonResponse
    {
        return $this->paginated('reports', $this->reports->list());
    }

    public function handle(HandleReportRequest $request, Report $report): JsonResponse
    {
        return response()->json([
            'message' => 'Laporan berhasil diperbarui.',
            'report' => $this->reports->handle($report, $request->user(), $request->validated()['status']),
        ]);
    }
}
