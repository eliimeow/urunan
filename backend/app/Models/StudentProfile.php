<?php

namespace App\Models;

use App\Models\Concerns\OrdersByPriority;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentProfile extends Model
{
    use OrdersByPriority;

    public const STATUS_PENDING = 'pending';
    public const STATUS_APPROVED = 'approved';
    public const STATUS_REJECTED = 'rejected';

    protected $fillable = [
        'user_id',
        'nim',
        'university',
        'faculty',
        'major',
        'entry_year',
        'campus_email',
        'ktm_path',
        'selfie_path',
        'bank_name',
        'account_number',
        'account_holder',
        'verification_status',
        'rejection_reason',
        'reviewed_by',
        'reviewed_at',
    ];

    protected $hidden = [
        'ktm_path',
        'selfie_path',
        'account_number',
    ];

    protected $casts = [
        'user_id' => 'integer',
        'reviewed_by' => 'integer',
        'account_number' => 'encrypted',
        'reviewed_at' => 'datetime',
    ];

    public function isApproved(): bool
    {
        return $this->verification_status === self::STATUS_APPROVED;
    }

    public function hasCompleteBankAccount(): bool
    {
        return !empty($this->bank_name) && !empty($this->account_number) && !empty($this->account_holder);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
