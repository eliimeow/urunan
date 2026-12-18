<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ProcessDisbursementRequest;
use App\Http\Resources\AdminDisbursementResource;
use App\Models\Disbursement;
use App\Services\Disbursement\DisbursementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DisbursementController extends Controller
{
    public function __construct(private DisbursementService $disbursements)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $disbursements = $this->disbursements->list($this->statusFilter($request), $this->filter($request, 'bank'), $this->searchFilter($request));

        return $this->paginated(
            'disbursements',
            $disbursements,
            AdminDisbursementResource::collection($disbursements->items())
        );
    }

    public function export(Request $request): StreamedResponse
    {
        return $this->disbursements->export($this->statusFilter($request), $this->filter($request, 'bank'), $this->searchFilter($request));
    }

    public function filters(): JsonResponse
    {
        return response()->json(['options' => $this->disbursements->banks()]);
    }

    public function process(ProcessDisbursementRequest $request, Disbursement $disbursement): JsonResponse
    {
        $data = $request->validated();

        return response()->json([
            'message' => 'Pencairan dana berhasil diproses.',
            'disbursement' => $this->disbursements->process(
                $disbursement,
                $request->user(),
                $data['status'],
                $data['note'] ?? null,
                $request->file('proof')
            ),
        ]);
    }
}
