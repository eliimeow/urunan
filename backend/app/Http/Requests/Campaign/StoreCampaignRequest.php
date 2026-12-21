<?php

namespace App\Http\Requests\Campaign;

use App\Models\Campaign;
use App\Models\CampaignDocument;
use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StoreCampaignRequest extends FormRequest
{
    public function authorize(): Response
    {
        return Gate::inspect('create', Campaign::class);
    }

    public function rules(): array
    {
        return [
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')->where('is_active', true)],
            'title' => ['required', 'string', 'max:160'],
            'short_description' => ['required', 'string', 'max:300'],
            'story' => ['required', 'string', 'max:20000'],
            'target_amount' => ['required', 'integer', 'min:10000'],
            'deadline_at' => ['required', 'date', 'after:today'],
            'cover_image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            // Draft boleh dilengkapi belakangan; yang langsung diajukan harus bisa diperiksa admin
            'documents' => [Rule::requiredIf($this->submitsForReview()), 'array', 'max:' . CampaignDocument::MAX_PER_CAMPAIGN],
            'documents.*' => ['file', 'mimes:' . CampaignDocument::MIMES, 'max:' . CampaignDocument::MAX_KILOBYTES],
            'submit_for_review' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'documents.required' => 'Lampirkan minimal 1 bukti pendukung.',
            'documents.max' => 'Bukti pendukung maksimal ' . CampaignDocument::MAX_PER_CAMPAIGN . ' berkas.',
            'documents.*.max' => 'Ukuran tiap bukti maksimal ' . intdiv(CampaignDocument::MAX_KILOBYTES, 1024) . ' MB.',
        ];
    }

    public function submitsForReview(): bool
    {
        return $this->boolean('submit_for_review', true);
    }
}
