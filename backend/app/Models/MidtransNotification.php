<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MidtransNotification extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'order_id',
        'transaction_status',
        'status_code',
        'gross_amount',
        'signature_valid',
        'payload',
        'processed_at',
        'created_at',
    ];

    protected $casts = [
        'signature_valid' => 'boolean',
        'payload' => 'array',
        'processed_at' => 'datetime',
        'created_at' => 'datetime',
    ];
}
