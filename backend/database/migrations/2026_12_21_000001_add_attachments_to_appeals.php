<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TABLES = ['suspension_appeals', 'campaign_appeals'];

    /** Lampiran selalu dibaca dan dihapus bersama bandingnya, jadi cukup satu kolom, bukan tabel sendiri. */
    public function up(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->json('attachments')->default('[]'));
        }
    }

    public function down(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, fn (Blueprint $table) => $table->dropColumn('attachments'));
        }
    }
};
