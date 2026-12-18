<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class StoreAppealRequest extends FormRequest
{
    public function rules(): array
    {
        return ['message' => ['required', 'string', 'min:10', 'max:2000']];
    }

    public function messages(): array
    {
        return [
            'message.required' => 'Jelaskan alasan banding Anda.',
            'message.min' => 'Alasan banding minimal 10 karakter.',
        ];
    }
}
