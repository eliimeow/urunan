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
            // Pencairan tidak boleh ditandai cair tanpa bukti transfer yang bisa dilihat pemilik kampanye
            'proof' => ['required_if:status,' . Disbursement::STATUS_PROCESSED, 'nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ];
    }

    public function messages(): array
    {
        return ['proof.required_if' => 'Unggah foto bukti pencairan terlebih dahulu.'];
    }
}
