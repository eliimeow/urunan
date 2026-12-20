<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePasswordRequest extends FormRequest
{
    /** Password lama tidak diminta dari akun Google yang belum pernah membuat password. */
    public function rules(): array
    {
        $rules = ['password' => ['required', 'string', 'min:8', 'max:100', 'confirmed']];

        if ($this->user()->has_password) {
            $rules['current_password'] = ['required', 'string', 'current_password'];
            $rules['password'][] = 'different:current_password';
        }

        return $rules;
    }
}
