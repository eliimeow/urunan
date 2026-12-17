<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CampaignReaction extends Model
{
    public const TYPE_LIKE = 'like';
    public const TYPE_DISLIKE = 'dislike';

    protected $fillable = [
        'campaign_id',
        'user_id',
        'type',
    ];

    protected $casts = [
        'campaign_id' => 'integer',
        'user_id' => 'integer',
    ];

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
