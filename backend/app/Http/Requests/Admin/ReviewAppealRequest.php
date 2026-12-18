<?php

namespace App\Http\Requests\Admin;

use App\Models\SuspensionAppeal;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewAppealRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'action' => ['required', Rule::in(SuspensionAppeal::ACTIONS)],
            // Menyetujui boleh tanpa catatan; menolak atau menjadikan permanen harus dijelaskan
            'response' => ['required_unless:action,' . SuspensionAppeal::ACTION_APPROVE, 'nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return ['response.required_unless' => 'Alasan keputusan wajib diisi agar pengguna tahu penyebabnya.'];
    }
}
