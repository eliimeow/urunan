<?php

namespace App\Http\Requests\Admin;

use App\Http\Requests\Concerns\LowercasesEmail;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
{
    use LowercasesEmail;

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'min:2', 'max:120'],
            'email' => ['sometimes', 'required', 'email', 'max:190', Rule::unique('users', 'email')->ignore($this->route('user'))],
            // Kosong berarti password tidak diubah
            'password' => ['nullable', 'string', 'min:8', 'max:100'],
            'phone' => ['nullable', 'string', 'max:20'],
            'role' => ['sometimes', 'required', Rule::in(User::ROLES)],
        ];
    }
}
