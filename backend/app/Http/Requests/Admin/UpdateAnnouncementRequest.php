<?php

namespace App\Http\Requests\Admin;

use App\Services\Support\SafeLink;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateAnnouncementRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'is_active' => ['required', 'boolean'],
            'tone' => ['required', Rule::in(['info', 'success', 'warning', 'error'])],
            'message' => ['nullable', 'required_if:is_active,true', 'string', 'max:200'],
            // Tautan boleh kosong, tetapi teks dan tujuannya harus sama-sama terisi
            'link_label' => ['nullable', 'required_with:href', 'string', 'max:30'],
            'target' => ['required', Rule::in(SafeLink::TARGETS)],
            'href' => ['nullable', 'required_with:link_label', 'string', 'max:500'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isEmpty() && $this->input('href') && $error = SafeLink::error($this->input('target'), $this->input('href'))) {
                $validator->errors()->add('href', $error);
            }
        });
    }

    public function messages(): array
    {
        return [
            'message.required_if' => 'Isi pengumuman wajib diisi sebelum ditampilkan.',
            'link_label.required_with' => 'Teks tautan wajib diisi.',
            'href.required_with' => 'Tujuan tautan wajib diisi.',
        ];
    }
}
