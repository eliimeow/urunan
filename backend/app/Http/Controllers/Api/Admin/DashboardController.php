<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\DashboardService;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __construct(private DashboardService $dashboard)
    {
    }

    public function stats(): JsonResponse
    {
        return response()->json($this->dashboard->stats());
    }

    public function auditLogs(): JsonResponse
    {
        return $this->paginated('audit_logs', $this->dashboard->auditLogs());
    }
}
