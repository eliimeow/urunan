<?php

namespace App\Http\Requests\Student;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SubmitStudentProfileRequest extends FormRequest
{
    public function rules(): array
    {
        $existing = $this->user()->studentProfile;
        $fileRequirement = $existing ? 'nullable' : 'required';

        return [
            'nim' => ['required', 'string', 'max:30'],
            'university' => [
                'required',
                'string',
                'max:150',
                // NIM harus unik di dalam satu universitas
                Rule::unique('student_profiles', 'university')
                    ->where(fn ($query) => $query->where('nim', $this->input('nim')))
                    ->ignore($existing?->id),
            ],
            'faculty' => ['nullable', 'string', 'max:150'],
            'major' => ['required', 'string', 'max:150'],
            'entry_year' => ['nullable', 'integer', 'min:1990', 'max:' . (date('Y') + 1)],
            'campus_email' => ['nullable', 'email', 'max:190'],
            'bank_name' => ['required', 'string', 'max:60'],
            'account_number' => ['required', 'string', 'max:60'],
            'account_holder' => ['required', 'string', 'max:120'],
            'ktm' => [$fileRequirement, 'image', 'max:4096'],
            'selfie' => [$fileRequirement, 'image', 'max:4096'],
        ];
    }
}
