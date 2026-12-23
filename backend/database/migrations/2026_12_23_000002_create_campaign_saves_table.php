<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_saves', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('created_at');

            $table->unique(['user_id', 'campaign_id'], 'campaign_saves_user_campaign_unique');
            $table->index('campaign_id', 'campaign_saves_campaign_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_saves');
    }
};
