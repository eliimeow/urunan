<?php

namespace App\Http\Requests\Campaign;

use App\Models\Campaign;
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
            'category_id' => ['required', Rule::exists('categories', 'id')->where('is_active', true)],
            'title' => ['required', 'string', 'max:160'],
            'short_description' => ['required', 'string', 'max:300'],
            'story' => ['required', 'string'],
            'target_amount' => ['required', 'integer', 'min:10000'],
            'deadline_at' => ['required', 'date', 'after:today'],
            'cover_image' => ['nullable', 'image', 'max:4096'],
            'submit_for_review' => ['sometimes', 'boolean'],
        ];
    }
}
