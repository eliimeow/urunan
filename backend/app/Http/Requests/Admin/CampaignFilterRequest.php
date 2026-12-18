<?php

namespace App\Http\Requests\Admin;

use App\Models\UserSuspension;
use App\Services\Campaign\CampaignModerationService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Filter moderasi kampanye; dipakai bersama oleh daftar dan export CSV. */
class CampaignFilterRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer'],
            'tag' => ['nullable', Rule::in(UserSuspension::TAGS)],
            'suspension' => ['nullable', Rule::in(CampaignModerationService::SUSPENSION_TYPES)],
        ];
    }
}
