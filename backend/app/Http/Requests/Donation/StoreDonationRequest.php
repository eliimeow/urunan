<?php

namespace App\Http\Requests\Donation;

use App\Services\Donation\DonationService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDonationRequest extends FormRequest
{
    private const MIN_AMOUNT = 5000;

    /** Status kampanye diperiksa sebelum validasi input. */
    public function authorize(DonationService $donations): bool
    {
        $donations->ensureCampaignAcceptsDonations($this->route('campaign'));

        return true;
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'integer', 'min:' . self::MIN_AMOUNT, 'max:1000000000'],
            'payment_method' => ['required', Rule::in(array_keys(config('midtrans.payment_methods')))],
            'is_anonymous' => ['sometimes', 'boolean'],
            'message' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'amount.min' => 'Minimal donasi Rp ' . number_format(self::MIN_AMOUNT, 0, ',', '.') . '.',
        ];
    }
}
