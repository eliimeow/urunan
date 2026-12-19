<?php

namespace App\Services\Campaign;

use App\Models\Campaign;
use Illuminate\Support\Arr;

/** Kolom CSV kampanye, dipakai export admin dan riwayat milik pengguna. */
class CampaignCsvColumns
{
    /** @return array<string, callable> */
    public static function all(): array
    {
        return [
            'ID' => fn (Campaign $row) => $row->id,
            'Judul' => fn (Campaign $row) => $row->title,
            'Kategori' => fn (Campaign $row) => $row->category?->name,
            'Pemilik' => fn (Campaign $row) => $row->user?->name,
            'Email Pemilik' => fn (Campaign $row) => $row->user?->email,
            'Universitas' => fn (Campaign $row) => $row->user?->studentProfile?->university,
            'Target' => fn (Campaign $row) => $row->target_amount,
            'Terkumpul' => fn (Campaign $row) => $row->collected_amount,
            'Jumlah Donatur' => fn (Campaign $row) => $row->donors_count,
            'Status' => fn (Campaign $row) => $row->status,
            'Mendesak' => fn (Campaign $row) => $row->is_featured,
            'Alasan Penolakan' => fn (Campaign $row) => $row->rejection_reason,
            'Tag Suspend' => fn (Campaign $row) => $row->activeSuspension?->tag,
            'Suspend Permanen' => fn (Campaign $row) => $row->activeSuspension?->is_permanent,
            'Alasan Suspend' => fn (Campaign $row) => $row->activeSuspension?->reason,
            'Tenggat' => fn (Campaign $row) => $row->deadline_at,
            'Dibuat' => fn (Campaign $row) => $row->created_at,
            'Dipublikasikan' => fn (Campaign $row) => $row->published_at,
        ];
    }

    /**
     * Untuk pemiliknya: tanpa data diri sendiri dan kolom yang hanya berguna bagi admin.
     *
     * @return array<string, callable>
     */
    public static function forOwner(): array
    {
        return Arr::except(self::all(), ['Pemilik', 'Email Pemilik', 'Universitas', 'Mendesak', 'Alasan Penolakan']);
    }
}
