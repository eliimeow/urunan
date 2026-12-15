<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaign_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->enum('type', ['medical', 'receipt', 'supporting', 'other'])->default('supporting');
            $table->string('title', 150)->nullable();
            $table->string('file_path', 255);
            $table->string('mime_type', 100)->nullable();
            $table->unsignedInteger('file_size')->nullable();
            $table->timestamps();

            $table->index('campaign_id', 'campaign_documents_campaign_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_documents');
    }
};
