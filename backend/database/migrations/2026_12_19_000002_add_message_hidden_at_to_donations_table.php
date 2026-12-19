<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Terisi bila admin menyembunyikan pesan donasi dari publik; donasinya sendiri tidak berubah. */
    public function up(): void
    {
        Schema::table('donations', fn (Blueprint $table) => $table->timestamp('message_hidden_at')->nullable());
    }

    public function down(): void
    {
        Schema::table('donations', fn (Blueprint $table) => $table->dropColumn('message_hidden_at'));
    }
};
