<?php

namespace App\Http\Requests\Campaign;

use Illuminate\Foundation\Http\FormRequest;

class StoreReportRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'reporter_name' => ['nullable', 'string', 'max:120'],
            'reporter_email' => ['bail', 'nullable', 'string', 'max:190', 'email'],
            'reason' => ['required', 'in:fraud,false_info,inappropriate,duplicate,other'],
            'detail' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
