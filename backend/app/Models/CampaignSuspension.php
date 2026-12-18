<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** Riwayat suspend kampanye. Tag-nya sama dengan suspend akun (UserSuspension::TAGS). */
class CampaignSuspension extends Model
{
    protected $fillable = ['campaign_id', 'suspended_by', 'tag', 'reason', 'is_permanent', 'lifted_at', 'lifted_by'];

    protected $casts = [
        'is_permanent' => 'boolean',
        'lifted_at' => 'datetime',
    ];

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class)->withTrashed();
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'suspended_by')->withTrashed();
    }

    public function appeals(): HasMany
    {
        return $this->hasMany(CampaignAppeal::class, 'suspension_id')->orderByDesc('id');
    }
}
