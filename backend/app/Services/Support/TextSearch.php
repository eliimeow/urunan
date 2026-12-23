<?php

namespace App\Services\Support;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

/** Pencarian teks untuk daftar kampanye, panel admin, dan riwayat pengguna. */
class TextSearch
{
    /**
     * Cocokkan sebagian teks tanpa membedakan huruf besar, atau nomor ("4" maupun "#4") pada `$idColumn`.
     *
     * @param  string[]  $columns  Kolom sendiri ("title") atau milik relasi ("user.name")
     * @param  string|null  $idColumn  Null bila nomornya tidak perlu ikut dicari
     */
    public static function apply(Builder $query, string $search, array $columns, ?string $idColumn = 'id'): Builder
    {
        $like = '%' . preg_replace('/[!%_]/', '!$0', mb_strtolower($search)) . '%';
        // Bukan backslash: SQLite tidak punya escape bawaan, dan PDO PostgreSQL salah membaca '\'
        // Kata kuncinya selalu parameter; nama kolom tidak bisa, jadi dikutip agar tidak pernah terbaca sebagai SQL
        $match = fn (Builder $q, string $column) => $q->whereRaw(
            "LOWER({$q->getGrammar()->wrap($q->qualifyColumn($column))}) LIKE ? ESCAPE '!'",
            [$like]
        );

        return $query->where(function (Builder $q) use ($search, $columns, $idColumn, $match) {
            foreach ($columns as $column) {
                if (str_contains($column, '.')) {
                    $q->orWhereHas(Str::beforeLast($column, '.'), fn ($related) => $match($related, Str::afterLast($column, '.')));
                } else {
                    $q->orWhere(fn ($own) => $match($own, $column));
                }
            }
            // Maksimal 18 digit agar tidak melampaui bigint
            if ($idColumn !== null && preg_match('/^#?(\d{1,18})$/', $search, $number)) {
                $q->orWhere($q->qualifyColumn($idColumn), (int) $number[1]);
            }
        });
    }
}
