<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\HandleReportRequest;
use App\Models\Report;
use App\Services\Campaign\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(private ReportService $reports)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->paginated('reports', $this->reports->list($this->statusFilter($request), $this->filter($request, 'reason'), $this->searchFilter($request)));
    }

    public function export(Request $request): StreamedResponse
    {
        return $this->reports->export($this->statusFilter($request), $this->filter($request, 'reason'), $this->searchFilter($request));
    }

    public function handle(HandleReportRequest $request, Report $report): JsonResponse
    {
        return response()->json([
            'message' => 'Laporan berhasil diperbarui.',
            'report' => $this->reports->handle($report, $request->user(), $request->validated()['status']),
        ]);
    }
}
