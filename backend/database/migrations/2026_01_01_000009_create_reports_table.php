<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->cascadeOnDelete();
            $table->string('reporter_name', 120)->nullable();
            $table->string('reporter_email', 190)->nullable();
            $table->enum('reason', ['fraud', 'false_info', 'inappropriate', 'duplicate', 'other']);
            $table->text('detail')->nullable();
            $table->enum('status', ['open', 'investigating', 'resolved', 'dismissed'])
                ->default('open')
                ->index('reports_status_index');
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('handled_at')->nullable();
            $table->timestamps();

            $table->index('campaign_id', 'reports_campaign_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
