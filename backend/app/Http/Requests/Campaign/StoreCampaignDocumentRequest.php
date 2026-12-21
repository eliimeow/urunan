<?php

namespace App\Http\Requests\Campaign;

use App\Models\CampaignDocument;
use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreCampaignDocumentRequest extends FormRequest
{
    public function authorize(): Response
    {
        return Gate::inspect('manage', $this->route('campaign'));
    }

    public function rules(): array
    {
        return [
            'type' => ['required', 'in:medical,receipt,supporting,other'],
            'title' => ['nullable', 'string', 'max:150'],
            'file' => ['required', 'file', 'mimes:' . CampaignDocument::MIMES, 'max:' . CampaignDocument::MAX_KILOBYTES],
        ];
    }
}
