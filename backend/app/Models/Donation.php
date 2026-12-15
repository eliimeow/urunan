<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Donation extends Model
{
    protected $fillable = [
        'order_id',
        'campaign_id',
        'user_id',
        'is_anonymous',
        'message',
        'amount',
        'status',
        'snap_token',
        'snap_redirect_url',
        'payment_type',
        'midtrans_transaction_id',
        'midtrans_transaction_status',
        'midtrans_fraud_status',
        'paid_at',
        'expired_at',
    ];

    protected $casts = [
        'is_anonymous' => 'boolean',
        'amount' => 'integer',
        'paid_at' => 'datetime',
        'expired_at' => 'datetime',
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
