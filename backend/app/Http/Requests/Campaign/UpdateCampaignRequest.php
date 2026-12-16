<?php

namespace App\Http\Requests\Campaign;

use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class UpdateCampaignRequest extends FormRequest
{
    public function authorize(): Response
    {
        return Gate::inspect('manage', $this->route('campaign'));
    }

    public function rules(): array
    {
        return [
            'category_id' => ['sometimes', 'exists:categories,id'],
            'title' => ['sometimes', 'string', 'max:160'],
            'short_description' => ['sometimes', 'string', 'max:300'],
            'story' => ['sometimes', 'string'],
            'target_amount' => ['sometimes', 'integer', 'min:10000'],
            'deadline_at' => ['sometimes', 'date', 'after:today'],
            'cover_image' => ['nullable', 'image', 'max:4096'],
        ];
    }
}
