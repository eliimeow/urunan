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

    public function messages(): array
    {
        $rupiah = fn (int $amount) => 'Rp ' . number_format($amount, 0, ',', '.');

        return [
            'amount.min' => 'Minimal pencairan ' . $rupiah(DisbursementService::MIN_AMOUNT) . '.',
            'amount.max' => 'Saldo tersedia untuk dicairkan hanya ' . $rupiah($this->route('campaign')->availableBalance()) . '.',
        ];
    }
}
