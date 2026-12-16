<?php

namespace App\Http\Requests\Admin;

use App\Services\Campaign\CampaignModerationService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewCampaignRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'action' => ['required', Rule::in(CampaignModerationService::ACTIONS)],
            'rejection_reason' => ['required_if:action,reject', 'nullable', 'string', 'max:500'],
        ];
    }
}
