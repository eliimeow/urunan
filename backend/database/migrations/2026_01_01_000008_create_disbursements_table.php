<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('disbursements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->restrictOnDelete();
            $table->unsignedBigInteger('amount');
            $table->unsignedBigInteger('platform_fee')->default(0);

            $table->string('bank_name', 60);
            $table->string('account_number', 255);
            $table->string('account_holder', 120);

            $table->enum('status', ['pending', 'processed', 'failed'])
                ->default('pending')
                ->index('disbursements_status_index');
            $table->string('proof_path', 255)->nullable();
            $table->string('note', 500)->nullable();
            $table->foreignId('processed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->index('campaign_id', 'disbursements_campaign_index');
        });

        // SQLite (dipakai saat testing) tidak mendukung ADD CONSTRAINT
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement('ALTER TABLE disbursements ADD CONSTRAINT chk_disb_amount CHECK (amount > 0)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('disbursements');
    }
};
