<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/** Menghapus semua data yang dibuat DemoSeeder. */
class DemoCleanupSeeder extends Seeder
{
    public function run(DemoSeeder $demo): void
    {
        $demo->clean();
    }
}
