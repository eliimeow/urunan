<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('campaigns', function (Blueprint $table) {
            $table->unsignedBigInteger('views_count')->default(0);
        });

        Schema::create('campaign_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->string('path', 255);
            $table->timestamps();

            $table->index('campaign_id', 'campaign_images_campaign_index');
        });

        Schema::create('campaign_reactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->enum('type', ['like', 'dislike']);
            $table->timestamps();

            // Satu pengguna hanya punya satu reaksi per kampanye
            $table->unique(['campaign_id', 'user_id'], 'campaign_reactions_campaign_user_unique');
            $table->index(['campaign_id', 'type'], 'campaign_reactions_campaign_type_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_reactions');
        Schema::dropIfExists('campaign_images');
        Schema::table('campaigns', function (Blueprint $table) {
            $table->dropColumn('views_count');
        });
    }
};
