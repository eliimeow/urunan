<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->string('title', 160);
            $table->string('slug', 190)->unique();
            $table->string('short_description', 300);
            $table->mediumText('story');
            $table->string('cover_image', 255)->nullable();

            $table->unsignedBigInteger('target_amount');
            $table->unsignedBigInteger('collected_amount')->default(0);
            $table->unsignedInteger('donors_count')->default(0);
            $table->dateTime('deadline_at');

            // Database lama mendapat 'suspended' dari migrasi create_campaign_suspensions_tables
            $table->enum('status', ['draft', 'pending_review', 'active', 'completed', 'closed', 'rejected', 'suspended'])
                ->default('draft');
            $table->string('rejection_reason', 500)->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->boolean('is_featured')->default(false);

            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'published_at'], 'campaigns_status_published_index');
            $table->index(['category_id', 'status'], 'campaigns_category_status_index');
            $table->index('user_id', 'campaigns_user_index');
            // SQLite (dipakai saat testing) tidak mendukung index fulltext
            if (DB::getDriverName() !== 'sqlite') {
                $table->fullText(['title', 'short_description'], 'campaigns_search_fulltext');
            }
        });

        // SQLite (dipakai saat testing) tidak mendukung ADD CONSTRAINT
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement('ALTER TABLE campaigns ADD CONSTRAINT chk_campaign_target CHECK (target_amount > 0)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('campaigns');
    }
};
