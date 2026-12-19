<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Disbursement\RequestDisbursementRequest;
use App\Models\Campaign;
use App\Services\Disbursement\DisbursementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DisbursementController extends Controller
{
    public function __construct(private DisbursementService $disbursements)
    {
    }

    /** Riwayat penarikan dari semua kampanye milik sendiri. */
    public function index(Request $request): JsonResponse
    {
        return response()->json($this->disbursements->historyOf($request->user(), $this->statusFilter($request), $this->searchFilter($request)));
    }

    public function export(Request $request): StreamedResponse
    {
        return $this->disbursements->exportOf($request->user(), $this->statusFilter($request), $this->searchFilter($request));
    }

    public function summary(Request $request): JsonResponse
    {
        return response()->json(['summary' => $this->disbursements->summaryOf($request->user())]);
    }

    public function store(RequestDisbursementRequest $request, Campaign $campaign): JsonResponse
    {
        $data = $request->validated();
        $disbursement = $this->disbursements->request(
            $campaign,
            $request->user()->studentProfile,
            (int) $data['amount'],
            $data['note'] ?? null
        );

        return response()->json([
            'message' => 'Permintaan pencairan dana berhasil diajukan.',
            'disbursement' => $disbursement,
        ], 201);
    }
}
