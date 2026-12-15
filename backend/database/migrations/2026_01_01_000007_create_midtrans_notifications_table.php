<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('midtrans_notifications', function (Blueprint $table) {
            $table->id();
            $table->string('order_id', 64)->index('midtrans_notif_order_index');
            $table->string('transaction_status', 30)->nullable();
            $table->string('status_code', 10)->nullable();
            $table->string('gross_amount', 30)->nullable();
            $table->boolean('signature_valid')->default(false);
            $table->json('payload');
            $table->timestamp('processed_at')->nullable();
            $table->timestamp('created_at')->nullable()->index('midtrans_notif_created_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('midtrans_notifications');
    }
};
