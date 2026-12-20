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
            'ktm' => [$fileRequirement, 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'selfie' => [$fileRequirement, 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ];
    }

    public function messages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'max' => ':attribute maksimal :max karakter.',
            'university.unique' => 'NIM ini sudah terdaftar di universitas tersebut.',
            'entry_year.*' => 'Tahun Masuk tidak valid.',
            'campus_email.email' => 'Format Email Kampus tidak valid.',
            'mimes' => ':attribute harus berupa gambar JPG, PNG, atau WebP.',
            'ktm.max' => ':attribute maksimal 4 MB.',
            'selfie.max' => ':attribute maksimal 4 MB.',
            'uploaded' => ':attribute gagal diunggah. Ukurannya mungkin terlalu besar.',
        ];
    }

    public function attributes(): array
    {
        return [
            'nim' => 'NIM',
            'university' => 'Universitas',
            'faculty' => 'Fakultas',
            'major' => 'Program Studi',
            'entry_year' => 'Tahun Masuk',
            'campus_email' => 'Email Kampus',
            'bank_name' => 'Nama Bank',
            'account_number' => 'No. Rekening',
            'account_holder' => 'Nama Pemilik Rekening',
            'ktm' => 'Foto KTM',
            'selfie' => 'Selfie dengan KTM',
        ];
    }
}
