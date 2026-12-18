<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AuditLogFilterRequest;
use App\Services\Admin\AuditLogService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AuditLogController extends Controller
{
    public function __construct(private AuditLogService $logs)
    {
    }

    public function index(AuditLogFilterRequest $request): JsonResponse
    {
        return $this->paginated('audit_logs', $this->logs->list($request->validated()));
    }

    public function filters(): JsonResponse
    {
        return response()->json($this->logs->filterOptions());
    }

    public function export(AuditLogFilterRequest $request): StreamedResponse
    {
        $filters = $request->validated();

        return response()->streamDownload(function () use ($filters) {
            $output = fopen('php://output', 'w');
            $this->logs->writeCsv($output, $filters);
            fclose($output);
        }, 'audit-log-' . now()->format('Y-m-d') . '.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
