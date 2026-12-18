<?php

namespace App\Models;

use App\Models\Concerns\OrdersByPriority;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Disbursement extends Model
{
    use OrdersByPriority;

    public const STATUS_PENDING = 'pending';
    public const STATUS_PROCESSED = 'processed';
    public const STATUS_FAILED = 'failed';

    /** Status yang mengurangi saldo kampanye yang bisa dicairkan. */
    public const RESERVING_STATUSES = [self::STATUS_PENDING, self::STATUS_PROCESSED];

    protected $fillable = [
        'campaign_id',
        'amount',
        'platform_fee',
        'bank_name',
        'account_number',
        'account_holder',
        'status',
        'proof_path',
        'note',
        'processed_by',
        'processed_at',
    ];

    protected $casts = [
        'campaign_id' => 'integer',
        'processed_by' => 'integer',
        'amount' => 'integer',
        'platform_fee' => 'integer',
        'account_number' => 'encrypted',
        'processed_at' => 'datetime',
    ];

    /** Hanya 4 digit terakhir yang terlihat. */
    public function maskedAccountNumber(): string
    {
        $number = (string) $this->account_number;

        return str_repeat('*', max(0, strlen($number) - 4)) . substr($number, -4);
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(Campaign::class);
    }

    public function processor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by');
    }
}
