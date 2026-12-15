<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_updates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->string('title', 160);
            $table->text('content');
            $table->string('image', 255)->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['campaign_id', 'created_at'], 'campaign_updates_campaign_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_updates');
    }
};
