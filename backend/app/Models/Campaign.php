<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Campaign extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'category_id',
        'title',
        'slug',
        'short_description',
        'story',
        'cover_image',
        'target_amount',
        'collected_amount',
        'donors_count',
        'deadline_at',
        'status',
        'rejection_reason',
        'reviewed_by',
        'reviewed_at',
        'published_at',
        'is_featured',
    ];

    protected $casts = [
        'target_amount' => 'integer',
        'collected_amount' => 'integer',
        'donors_count' => 'integer',
        'deadline_at' => 'datetime',
        'reviewed_at' => 'datetime',
        'published_at' => 'datetime',
        'is_featured' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(CampaignDocument::class);
    }

    public function updates(): HasMany
    {
        return $this->hasMany(CampaignUpdate::class)->orderByDesc('created_at');
    }

    public function donations(): HasMany
    {
        return $this->hasMany(Donation::class);
    }

    public function disbursements(): HasMany
    {
        return $this->hasMany(Disbursement::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }
}
