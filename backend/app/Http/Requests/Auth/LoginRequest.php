<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\Concerns\LowercasesEmail;
use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    use LowercasesEmail;

    public function rules(): array
    {
        return [
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ];
    }
}
