<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/** Seluruh bagian dikirim sekaligus sesuai urutan tampilnya. */
class UpdateTermsRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            // Halamannya selalu ditautkan di footer, jadi tidak boleh kosong
            'terms' => ['required', 'array', 'max:30'],
            'terms.*.title' => ['required', 'string', 'max:150', 'distinct'],
            'terms.*.body' => ['required', 'string', 'max:3000'],
        ];
    }

    public function attributes(): array
    {
        return ['terms' => 'Syarat dan ketentuan', 'terms.*.title' => 'Judul', 'terms.*.body' => 'Isi'];
    }

    public function messages(): array
    {
        return ['terms.*.title.distinct' => 'Judul ini sudah ada.'];
    }
}
