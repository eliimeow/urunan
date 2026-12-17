<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Foto galeri kampanye yang tampil di halaman publik. */
class CampaignImage extends Model
{
    protected $fillable = [
        'campaign_id',
        'path',
    ];

    protected $casts = [
        'campaign_id' => 'integer',
    ];

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
