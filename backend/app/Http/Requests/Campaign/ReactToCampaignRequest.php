<?php

namespace App\Http\Requests\Campaign;

use Illuminate\Foundation\Http\FormRequest;

class ReactToCampaignRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            // null berarti reaksi dibatalkan
            'type' => ['present', 'nullable', 'in:like,dislike'],
        ];
    }
}
