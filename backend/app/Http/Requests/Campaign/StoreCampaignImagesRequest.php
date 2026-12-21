<?php

namespace App\Http\Requests\Campaign;

use App\Services\Campaign\CampaignImageService;
use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreCampaignImagesRequest extends FormRequest
{
    public function authorize(): Response
    {
        return Gate::inspect('editContent', $this->route('campaign'));
    }

    public function rules(): array
    {
        return [
            'images' => ['required', 'array', 'max:' . CampaignImageService::MAX_PER_UPLOAD],
            'images.*' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,gif', 'max:4096'],
        ];
    }
}
