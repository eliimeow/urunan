<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Tier sendiri tidak disimpan karena selalu dihitung dari donasi lunas (TierService). */
    public function up(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->boolean('hide_tier')->default(false));
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('hide_tier'));
    }
};
