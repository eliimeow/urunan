<?php

namespace App\Http\Requests\Admin;

use App\Services\Student\StudentVerificationService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewStudentRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'action' => ['required', Rule::in(StudentVerificationService::ACTIONS)],
            'rejection_reason' => ['required_if:action,reject', 'nullable', 'string', 'max:500'],
        ];
    }
}
