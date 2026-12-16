<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Disbursement\RequestDisbursementRequest;
use App\Models\Campaign;
use App\Services\Disbursement\DisbursementService;
use Illuminate\Http\JsonResponse;

class DisbursementController extends Controller
{
    public function __construct(private DisbursementService $disbursements)
    {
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
