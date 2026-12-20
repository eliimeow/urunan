<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Donasi lunas terbaru: beranda dan Pesan Donasi di admin
        Schema::table('donations', function (Blueprint $table) {
            $table->index(['status', 'paid_at', 'id'], 'donations_status_paid_index');
        });

        // Suka dan tidak suka milik satu pengguna: halaman Aktivitas
        Schema::table('campaign_reactions', function (Blueprint $table) {
            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::table('donations', function (Blueprint $table) {
            $table->dropIndex('donations_status_paid_index');
        });

        Schema::table('campaign_reactions', function (Blueprint $table) {
            $table->dropIndex(['user_id']);
        });
    }
};
