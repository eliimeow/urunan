<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UserSuspension extends Model
{
    public const TAG_SCAM = 'scam';
    public const TAG_ABUSE = 'abuse';
    public const TAG_SPAM = 'spam';
    public const TAG_FAKE_IDENTITY = 'fake_identity';
    public const TAG_HARASSMENT = 'harassment';
    public const TAG_OTHER = 'other';

    public const TAGS = [
        self::TAG_SCAM,
        self::TAG_ABUSE,
        self::TAG_SPAM,
        self::TAG_FAKE_IDENTITY,
        self::TAG_HARASSMENT,
        self::TAG_OTHER,
    ];

    protected $fillable = ['user_id', 'suspended_by', 'tag', 'reason', 'is_permanent', 'lifted_at', 'lifted_by'];

    protected $casts = [
        'is_permanent' => 'boolean',
        'lifted_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'suspended_by')->withTrashed();
    }

    public function appeals(): HasMany
    {
        return $this->hasMany(SuspensionAppeal::class, 'suspension_id');
    }

    public function isActive(): bool
    {
        return $this->lifted_at === null;
    }
}
