<?php

namespace App\Http\Requests\Admin;

use App\Models\UserSuspension;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SuspendCampaignRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'tag' => ['required', Rule::in(UserSuspension::TAGS)],
            'reason' => ['required', 'string', 'min:5', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => 'Pesan untuk pemilik kampanye wajib diisi.',
            'reason.min' => 'Pesan untuk pemilik kampanye minimal 5 karakter.',
        ];
    }
}
