<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Satu slide hero di landing page.
 *
 * `ctas` berisi daftar {placement, label, target, href}: tiap tombol punya tujuannya sendiri.
 */
class HeroSlide extends Model
{
    public const ILLUSTRATIONS = ['friends', 'jar', 'review'];

    /** Letak tombol: di bawah deskripsi (kiri) atau di dalam kartu (kanan). */
    public const CTA_PLACEMENTS = ['content', 'card'];

    protected $fillable = [
        'label',
        'headline',
        'headline_highlight',
        'description',
        'image',
        'illustration',
        'campaign_id',
        'card_title',
        'card_info',
        'ctas',
        'is_active',
        'position',
    ];

    protected $casts = [
        'campaign_id' => 'integer',
        'ctas' => 'array',
        'is_active' => 'boolean',
        'position' => 'integer',
    ];

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    /** Slide aktif; yang terhubung ke kampanye hanya selama kampanyenya masih menerima donasi. */
    public function scopeVisible(Builder $query): void
    {
        $query->where('is_active', true)->where(fn ($q) => $q
            ->whereNull('campaign_id')
            ->orWhereHas('campaign', fn ($campaign) => $campaign->open()));
    }
}
