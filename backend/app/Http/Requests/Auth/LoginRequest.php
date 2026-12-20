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
            // Panjangnya diperiksa lebih dulu agar pemeriksa format email tidak memproses teks raksasa
            'email' => ['bail', 'required', 'string', 'max:190', 'email'],
            'password' => ['required', 'string'],
        ];
    }
}
