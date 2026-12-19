<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    /** Nama ikon yang dikenal frontend (features/campaigns/category-icon.ts). */
    public const ICONS = ['utensils', 'heart-pulse', 'siren', 'graduation-cap', 'home', 'book-open', 'laptop', 'bus', 'ellipsis'];

    protected $fillable = [
        'name',
        'slug',
        'icon',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function campaigns(): HasMany
    {
        return $this->hasMany(Campaign::class);
    }
}
