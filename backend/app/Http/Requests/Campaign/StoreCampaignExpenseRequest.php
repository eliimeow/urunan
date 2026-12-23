<?php

namespace App\Http\Requests\Campaign;

use Illuminate\Auth\Access\Response;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreCampaignExpenseRequest extends FormRequest
{
    public function authorize(): Response
    {
        return Gate::inspect('editContent', $this->route('campaign'));
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:160'],
            'amount' => ['required', 'integer', 'min:1'],
            'spent_on' => ['required', 'date_format:Y-m-d', 'before_or_equal:today'],
            'receipt' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ];
    }

    public function messages(): array
    {
        return ['spent_on.before_or_equal' => 'Tanggal pemakaian tidak boleh setelah hari ini.'];
    }
}
