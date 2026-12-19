<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/** Semua kolom boleh kosong; yang kosong tidak ditampilkan. */
class UpdateContactRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'email' => ['present', 'nullable', 'email', 'max:120'],
            // Dipakai sebagai tautan wa.me, yang hanya menerima nomor dengan kode negara
            'whatsapp' => ['present', 'nullable', 'string', 'regex:/^62[0-9]{8,13}$/'],
            'instagram' => ['present', 'nullable', 'string', 'regex:/^[A-Za-z0-9._]{1,30}$/'],
            'address' => ['present', 'nullable', 'string', 'max:250'],
            'hours' => ['present', 'nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'email.email' => 'Format email tidak valid.',
            'whatsapp.regex' => 'Nomor WhatsApp tidak valid.',
            'instagram.regex' => 'Nama pengguna Instagram tidak valid.',
        ];
    }
}
