<?php

namespace App\Http\Requests\Donation;

use Illuminate\Foundation\Http\FormRequest;

/** Webhook terbuka untuk siapa pun, jadi bentuk dan panjangnya diperiksa sebelum dicatat ke midtrans_notifications. */
class MidtransNotificationRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'order_id' => ['nullable', 'string', 'max:64'],
            'transaction_status' => ['nullable', 'string', 'max:30'],
            'status_code' => ['nullable', 'string', 'max:10'],
            'gross_amount' => ['nullable', 'string', 'max:30'],
            'signature_key' => ['nullable', 'string', 'max:128'],
            // Tanpa nominalnya, refund sebagian tidak bisa diterapkan; ditolak agar Midtrans mengirimnya lagi
            'refund_amount' => ['nullable', 'required_if:transaction_status,partial_refund', 'numeric', 'min:0'],
        ];
    }
}
