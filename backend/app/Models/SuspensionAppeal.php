<?php

namespace App\Models;

use App\Models\Concerns\OrdersByPriority;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SuspensionAppeal extends Model
{
    use OrdersByPriority;

    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_REJECTED = 'rejected';
    /** Banding ditolak dan suspend dijadikan permanen; tidak bisa banding lagi. */
    public const STATUS_PERMANENT = 'permanent';

    /** Aksi admin pada banding. */
    public const ACTION_APPROVE = 'approve';
    public const ACTION_REJECT = 'reject';
    public const ACTION_PERMANENT = 'permanent';
    public const ACTIONS = [self::ACTION_APPROVE, self::ACTION_REJECT, self::ACTION_PERMANENT];

    protected $fillable = ['suspension_id', 'user_id', 'message', 'attachments', 'status', 'admin_response', 'reviewed_by', 'reviewed_at'];

    protected $casts = [
        'attachments' => 'array',
        'reviewed_at' => 'datetime',
    ];

    public function suspension(): BelongsTo
    {
        return $this->belongsTo(UserSuspension::class, 'suspension_id');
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
