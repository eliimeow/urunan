<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class CampaignUpdate extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'campaign_id',
        'title',
        'content',
        'image',
    ];

    protected $casts = [
        'campaign_id' => 'integer',
    ];

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }
}
