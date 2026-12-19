<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Pengaturan situs dari menu Konfigurasi Web; satu baris per fitur
        Schema::create('web_settings', function (Blueprint $table) {
            $table->id();
            $table->string('key', 60)->unique();
            $table->json('value');
            $table->timestamps();
        });

        Schema::create('hero_slides', function (Blueprint $table) {
            $table->id();
            $table->string('label', 50);
            $table->string('headline', 90);
            // Akhir judul yang digarisbawahi coretan
            $table->string('headline_highlight', 16)->nullable();
            $table->string('description', 250);
            $table->string('image')->nullable();
            $table->string('illustration', 20)->nullable();
            // Dana, target, dan progress selalu dibaca dari kampanyenya, tidak disalin ke sini
            $table->foreignId('campaign_id')->nullable()->constrained()->nullOnDelete();
            $table->string('card_title', 120)->nullable();
            $table->string('card_info', 120)->nullable();
            $table->json('ctas');
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('position');
            $table->timestamps();

            $table->index(['is_active', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hero_slides');
        Schema::dropIfExists('web_settings');
    }
};
