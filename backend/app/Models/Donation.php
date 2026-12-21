<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * `amount` adalah nominal yang dihitung di semua total. Saat sebagian direfund, nominalnya berkurang dan bagian yang
 * dikembalikan dicatat di `refunded_amount`; saat direfund seluruhnya, `amount` kembali ke nominal awal sebagai catatan.
 */
class Donation extends Model
{
    public const STATUS_PENDING = 'pending';
    public const STATUS_PAID = 'paid';
    public const STATUS_FAILED = 'failed';
    public const STATUS_EXPIRED = 'expired';
    public const STATUS_CANCELLED = 'cancelled';
    public const STATUS_REFUNDED = 'refunded';

    /** Status yang menarik kembali dana dari donasi lunas. */
    public const REVERSED_STATUSES = [self::STATUS_CANCELLED, self::STATUS_REFUNDED];

    /** Pengganti nama donatur yang disembunyikan. */
    public const HIDDEN_NAME = 'Orang Baik';

    protected $fillable = [
        'order_id',
        'campaign_id',
        'user_id',
        'is_anonymous',
        'message',
        'message_hidden_at',
        'amount',
        'refunded_amount',
        'status',
        'snap_token',
        'snap_redirect_url',
        'payment_type',
        'payment_instruction',
        'midtrans_transaction_id',
        'midtrans_transaction_status',
        'midtrans_fraud_status',
        'paid_at',
        'expired_at',
    ];

    protected $casts = [
        'campaign_id' => 'integer',
        'user_id' => 'integer',
        'is_anonymous' => 'boolean',
        'amount' => 'integer',
        'refunded_amount' => 'integer',
        'payment_instruction' => 'array',
        'message_hidden_at' => 'datetime',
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

    /** Anonim saat berdonasi, atau pemiliknya menyembunyikan nama di pengaturan. Relasi user harus memuat `hide_name`. */
    public function isNameHidden(): bool
    {
        return $this->is_anonymous || $this->user?->hide_name;
    }
}
