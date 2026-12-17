<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** File unggahan yang isinya disimpan di PostgreSQL (kolom bytea). */
class StoredFile extends Model
{
    public const PUBLIC = 'public';
    public const PRIVATE = 'private';

    public $incrementing = false;
    protected $keyType = 'string';

    protected $guarded = [];

    /** Kolom biner tidak ikut ke JSON. */
    protected $hidden = ['data'];
}
