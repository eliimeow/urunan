<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Alamat foto dari Google bisa mencapai ratusan karakter, dan login gagal bila tidak muat
        $this->changeType('TEXT');
    }

    public function down(): void
    {
        $this->changeType('VARCHAR(255) USING CASE WHEN LENGTH(avatar) <= 255 THEN avatar END');
    }

    private function changeType(string $type): void
    {
        // SQLite (dipakai saat testing) tidak membatasi panjang teks
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement("ALTER TABLE users ALTER COLUMN avatar TYPE {$type}");
        }
    }
};
