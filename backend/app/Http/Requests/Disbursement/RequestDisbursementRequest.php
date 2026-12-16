<?php

namespace App\Http\Requests\Disbursement;

use App\Services\Disbursement\DisbursementService;
use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class RequestDisbursementRequest extends FormRequest
{
    /** Kelengkapan rekening diperiksa sebelum validasi input. */
    public function authorize(DisbursementService $disbursements): Response
    {
        $access = Gate::inspect('requestDisbursement', $this->route('campaign'));

        if ($access->allowed()) {
            $disbursements->ensureBankAccountIsComplete($this->user()->studentProfile);
        }

        return $access;
    }

    public function rules(): array
    {
        $min = DisbursementService::MIN_AMOUNT;
        $max = max($min, $this->route('campaign')->availableBalance());

        return [
            'amount' => ['required', 'integer', "min:{$min}", "max:{$max}"],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
