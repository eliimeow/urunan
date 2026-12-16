<?php

namespace App\Http\Requests\Donation;

use App\Services\Donation\DonationService;
use Illuminate\Foundation\Http\FormRequest;

class StoreDonationRequest extends FormRequest
{
    /** Status kampanye diperiksa sebelum validasi input. */
    public function authorize(DonationService $donations): bool
    {
        $donations->ensureCampaignAcceptsDonations($this->route('campaign'));

        return true;
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'integer', 'min:1000', 'max:1000000000'],
            'is_anonymous' => ['sometimes', 'boolean'],
            'message' => ['nullable', 'string', 'max:500'],
        ];
    }
}
