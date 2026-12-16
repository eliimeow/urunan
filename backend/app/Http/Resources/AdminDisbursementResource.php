<?php

namespace App\Http\Resources;

use App\Models\Disbursement;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Pencairan dana untuk panel admin. Nomor rekening disamarkan.
 *
 * @mixin Disbursement
 */
class AdminDisbursementResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'campaign_id' => $this->campaign_id,
            'campaign' => $this->campaign,
            'amount' => $this->amount,
            'platform_fee' => $this->platform_fee,
            'bank_name' => $this->bank_name,
            'account_number_masked' => $this->maskedAccountNumber(),
            'account_holder' => $this->account_holder,
            'status' => $this->status,
            'proof_path' => $this->proof_path,
            'note' => $this->note,
            'processed_at' => $this->processed_at,
            'created_at' => $this->created_at,
        ];
    }

    private function maskedAccountNumber(): string
    {
        $number = (string) $this->account_number;

        return str_repeat('*', max(0, strlen($number) - 4)) . substr($number, -4);
    }
}
