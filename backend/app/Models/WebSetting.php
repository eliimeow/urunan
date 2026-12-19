<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Pengaturan situs yang dikelola admin lewat Konfigurasi Web; satu baris per fitur. */
class WebSetting extends Model
{
    public const HERO_CAROUSEL = 'hero_carousel';
    public const ANNOUNCEMENT = 'announcement';
    public const MARQUEE = 'marquee';
    public const FAQS = 'faqs';
    public const TERMS = 'terms';
    public const CONTACT = 'contact';

    protected $fillable = ['key', 'value'];

    protected $casts = ['value' => 'array'];
}
