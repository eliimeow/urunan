<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

/** Filter audit log; dipakai bersama oleh daftar dan export CSV. */
class AuditLogFilterRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:100'],
            'action' => ['nullable', 'string', 'max:80'],
            'type' => ['nullable', 'string', 'max:100'],
            'user_id' => ['nullable', 'integer'],
        ];
    }
}
