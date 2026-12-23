<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;

trait OrdersByPriority
{
    /**
     * Urutkan baris sesuai urutan nilai yang diberikan; nilai lain ditaruh paling akhir.
     *
     * @param  array<int, string>  $values
     */
    public function scopeOrderByPriority(Builder $query, string $column, array $values): Builder
    {
        $cases = '';
        foreach (array_keys($values) as $position) {
            $cases .= " WHEN ? THEN {$position}";
        }
        $last = count($values);

        // Nama kolom tidak bisa dikirim sebagai parameter, jadi dikutip agar tidak pernah terbaca sebagai SQL
        $column = $query->getGrammar()->wrap($query->qualifyColumn($column));

        return $query->orderByRaw("CASE {$column}{$cases} ELSE {$last} END", $values);
    }
}
