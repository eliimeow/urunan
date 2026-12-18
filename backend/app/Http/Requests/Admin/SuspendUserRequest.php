<?php

namespace App\Http\Requests\Admin;

use App\Models\UserSuspension;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SuspendUserRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'tag' => ['required', Rule::in(UserSuspension::TAGS)],
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
            'is_permanent' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => 'Pesan untuk pengguna wajib diisi.',
            'reason.min' => 'Pesan untuk pengguna minimal 5 karakter.',
        ];
    }
}
