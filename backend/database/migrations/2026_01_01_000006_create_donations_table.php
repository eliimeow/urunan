<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('donations', function (Blueprint $table) {
            $table->id();
            $table->string('order_id', 64)->unique('donations_order_id_unique');
            $table->foreignId('campaign_id')->constrained('campaigns')->restrictOnDelete();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();

            $table->boolean('is_anonymous')->default(false);
            $table->string('message', 500)->nullable();

            $table->unsignedBigInteger('amount');
            $table->enum('status', ['pending', 'paid', 'failed', 'expired', 'cancelled', 'refunded'])
                ->default('pending');

            $table->string('snap_token', 255)->nullable();
            $table->string('snap_redirect_url', 500)->nullable();
            $table->string('payment_type', 50)->nullable();
            $table->string('midtrans_transaction_id', 100)->nullable();
            $table->string('midtrans_transaction_status', 30)->nullable();
            $table->string('midtrans_fraud_status', 20)->nullable();

            $table->timestamp('paid_at')->nullable();
            $table->timestamp('expired_at')->nullable();
            $table->timestamps();

            $table->index(['campaign_id', 'status', 'paid_at'], 'donations_campaign_status_paid_index');
            $table->index(['status', 'created_at'], 'donations_status_created_index');
            $table->index('user_id', 'donations_user_index');
            $table->index(['status', 'is_anonymous', 'user_id', 'amount'], 'donations_leaderboard_index');
            $table->index(['status', 'is_anonymous', 'paid_at', 'user_id', 'amount'], 'donations_leaderboard_period_index');
        });

        // SQLite (dipakai saat testing) tidak mendukung ADD CONSTRAINT
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement('ALTER TABLE donations ADD CONSTRAINT chk_donation_amount CHECK (amount >= 1000)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('donations');
    }
};
