<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->string('title', 160);
            $table->unsignedBigInteger('amount');
            $table->date('spent_on');
            $table->string('receipt', 255)->nullable();
            $table->timestamps();

            $table->index('campaign_id', 'campaign_expenses_campaign_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_expenses');
    }
};
