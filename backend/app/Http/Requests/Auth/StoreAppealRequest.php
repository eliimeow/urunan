<?php

namespace App\Http\Requests\Auth;

use App\Services\Support\AppealAttachments;
use Illuminate\Foundation\Http\FormRequest;

class StoreAppealRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'message' => ['required', 'string', 'min:10', 'max:2000'],
            'attachments' => ['sometimes', 'array', 'max:' . AppealAttachments::MAX_FILES],
            'attachments.*' => ['file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:' . AppealAttachments::MAX_KILOBYTES],
        ];
    }

    public function messages(): array
    {
        return [
            'message.required' => 'Jelaskan alasan banding Anda.',
            'message.min' => 'Alasan banding minimal 10 karakter.',
            'attachments.max' => 'Lampiran maksimal ' . AppealAttachments::MAX_FILES . ' berkas.',
            'attachments.*.max' => 'Ukuran tiap lampiran maksimal ' . intdiv(AppealAttachments::MAX_KILOBYTES, 1024) . ' MB.',
        ];
    }
}
