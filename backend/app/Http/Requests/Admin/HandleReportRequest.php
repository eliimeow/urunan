<?php

namespace App\Http\Requests\Admin;

use App\Models\Report;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class HandleReportRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in([Report::STATUS_INVESTIGATING, Report::STATUS_RESOLVED, Report::STATUS_DISMISSED])],
        ];
    }
}
