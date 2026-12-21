<?php

namespace App\Models;

use App\Models\Concerns\OrdersByPriority;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Banding atas suspend kampanye. Status dan aksinya memakai konstanta SuspensionAppeal. */
class CampaignAppeal extends Model
{
    use OrdersByPriority;

    protected $fillable = ['suspension_id', 'user_id', 'message', 'attachments', 'status', 'admin_response', 'reviewed_by', 'reviewed_at'];

    protected $casts = [
        'attachments' => 'array',
        'reviewed_at' => 'datetime',
    ];

    public function suspension(): BelongsTo
    {
        return $this->belongsTo(CampaignSuspension::class, 'suspension_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by')->withTrashed();
    }
}
