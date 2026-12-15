<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentProfile extends Model
{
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
        'account_number' => 'encrypted',
        'reviewed_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
