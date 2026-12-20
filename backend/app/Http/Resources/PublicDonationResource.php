<?php

namespace App\Http\Resources;

use App\Models\Donation;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Donasi yang tampil di halaman publik. Nama donatur anonim disamarkan; fotonya dan pesan yang disembunyikan admin tidak dikirim.
 *
 * @mixin Donation
 */
class PublicDonationResource extends JsonResource
{
    public function toArray($request): array
    {
        return [
            'id' => $this->id,
            'donor_name' => $this->isNameHidden() ? Donation::HIDDEN_NAME : ($this->user->name ?? 'Donatur'),
            'avatar' => $this->isNameHidden() ? null : $this->user?->avatar,
            'is_anonymous' => $this->isNameHidden(),
            'amount' => $this->amount,
            'message' => $this->message_hidden_at ? null : $this->message,
            'paid_at' => $this->paid_at,
        ];
    }
}
