<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Satu pemakaian dana yang sudah cair, ditulis penggalang dana dan tampil di halaman kampanye. */
class CampaignExpense extends Model
{
    protected $fillable = [
        'campaign_id',
        'title',
        'amount',
        'spent_on',
        'receipt',
    ];

    protected $casts = [
        'campaign_id' => 'integer',
        'amount' => 'integer',
        'spent_on' => 'date:Y-m-d',
    ];
}
