<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Akun dari Google diberi password acak yang tidak diketahui pemiliknya, jadi perlu dibedakan. */
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->boolean('has_password')->default(true));

        // Akun yang dibuat lewat Google terverifikasi saat itu juga; yang hanya ditautkan, belakangan
        DB::table('users')
            ->whereNotNull('google_id')
            ->whereColumn('email_verified_at', 'created_at')
            ->update(['has_password' => false]);
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('has_password'));
    }
};
