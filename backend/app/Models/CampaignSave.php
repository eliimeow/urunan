<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Kampanye yang disimpan pengguna untuk dibuka lagi. */
class CampaignSave extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'campaign_id',
        'user_id',
    ];
}
