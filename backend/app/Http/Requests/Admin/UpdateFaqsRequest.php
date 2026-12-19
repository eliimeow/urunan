<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/** Seluruh daftar FAQ dikirim sekaligus sesuai urutan tampilnya; daftar kosong menyembunyikan bagiannya. */
class UpdateFaqsRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'faqs' => ['present', 'array', 'max:20'],
            'faqs.*.question' => ['required', 'string', 'max:150', 'distinct'],
            'faqs.*.answer' => ['required', 'string', 'max:1000'],
        ];
    }

    public function attributes(): array
    {
        return ['faqs' => 'FAQ', 'faqs.*.question' => 'Pertanyaan', 'faqs.*.answer' => 'Jawaban'];
    }

    public function messages(): array
    {
        return ['faqs.*.question.distinct' => 'Pertanyaan ini sudah ada.'];
    }
}
