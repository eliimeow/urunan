<?php

namespace App\Http\Requests\Admin;

use App\Services\Campaign\HomeService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMarqueeRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'is_active' => ['required', 'boolean'],
            'sort' => ['required', Rule::in(HomeService::MARQUEE_SORTS)],
            'period' => ['required', Rule::in(array_keys(HomeService::MARQUEE_PERIOD_DAYS))],
            'limit' => ['required', 'integer', 'min:1', 'max:30'],
            'speed' => ['required', Rule::in(['slow', 'normal', 'fast'])],
        ];
    }

    public function attributes(): array
    {
        return ['sort' => 'Urutan', 'period' => 'Periode', 'limit' => 'Jumlah donasi', 'speed' => 'Kecepatan'];
    }
}
