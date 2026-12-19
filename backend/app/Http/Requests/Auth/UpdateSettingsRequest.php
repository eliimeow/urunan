<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingsRequest extends FormRequest
{
    /** Tiap sakelar disimpan sendiri, jadi cukup mengirim yang berubah. */
    public function rules(): array
    {
        return [
            'hide_name' => ['required_without:hide_from_leaderboard', 'boolean'],
            'hide_from_leaderboard' => ['required_without:hide_name', 'boolean'],
        ];
    }
}
