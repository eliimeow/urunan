<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Kode bayar atau QR untuk halaman pembayaran; null bila dibayar di halaman Midtrans. */
    public function up(): void
    {
        Schema::table('donations', fn (Blueprint $table) => $table->json('payment_instruction')->nullable());
    }

    public function down(): void
    {
        Schema::table('donations', fn (Blueprint $table) => $table->dropColumn('payment_instruction'));
    }
};
