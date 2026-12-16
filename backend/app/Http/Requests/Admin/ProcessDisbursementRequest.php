<?php

namespace App\Http\Requests\Admin;

use App\Models\Disbursement;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProcessDisbursementRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in([Disbursement::STATUS_PROCESSED, Disbursement::STATUS_FAILED])],
            'note' => ['nullable', 'string', 'max:500'],
            'proof' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf,webp', 'max:4096'],
        ];
    }
}
