<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CampaignDocument extends Model
{
    protected $fillable = [
        'campaign_id',
        'type',
        'title',
        'file_path',
        'mime_type',
        'file_size',
    ];

    protected $casts = [
        'campaign_id' => 'integer',
        'file_size' => 'integer',
    ];

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
