<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class UserNotification extends Model
{
    public const TYPE_DONATION = 'donation';
    public const TYPE_CAMPAIGN_APPROVED = 'campaign_approved';
    public const TYPE_CAMPAIGN_REJECTED = 'campaign_rejected';
    public const TYPE_VERIFICATION_APPROVED = 'verification_approved';
    public const TYPE_VERIFICATION_REJECTED = 'verification_rejected';
    public const TYPE_DISBURSEMENT_PROCESSED = 'disbursement_processed';
    public const TYPE_DISBURSEMENT_FAILED = 'disbursement_failed';
    public const TYPE_CAMPAIGN_UPDATE = 'campaign_update';

    public const UPDATED_AT = null;

    protected $fillable = [
        'user_id',
        'type',
        'title',
        'body',
        'link',
        'read_at',
        'created_at',
    ];

    protected $casts = [
        'user_id' => 'integer',
        'read_at' => 'datetime',
    ];

    protected $hidden = ['user_id'];
}
