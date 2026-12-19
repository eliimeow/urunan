<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateHeroSettingsRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'autoplay' => ['required', 'boolean'],
            'interval_seconds' => ['required', 'integer', 'min:3', 'max:30'],
            'max_slides' => ['required', 'integer', 'min:1', 'max:10'],
        ];
    }

    public function attributes(): array
    {
        return ['interval_seconds' => 'Interval', 'max_slides' => 'Jumlah slide'];
    }
}
