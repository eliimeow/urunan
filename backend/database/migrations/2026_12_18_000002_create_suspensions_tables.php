<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Suspend disimpan sebagai riwayat (bukan kolom di users) agar alasan, tag, admin pelaku,
     * dan banding tetap tercatat meski akun sudah dipulihkan lalu disuspend lagi.
     * users.is_active tetap menjadi sumber kebenaran untuk cek akses.
     */
    public function up(): void
    {
        Schema::create('user_suspensions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('suspended_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('tag', 30);
            $table->text('reason');
            $table->boolean('is_permanent')->default(false);
            $table->timestamp('lifted_at')->nullable();
            $table->foreignId('lifted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['user_id', 'lifted_at']);
        });

        // Satu pengguna hanya boleh punya satu suspend yang masih berlaku
        DB::statement('CREATE UNIQUE INDEX user_suspensions_one_active_per_user ON user_suspensions (user_id) WHERE lifted_at IS NULL');

        Schema::create('suspension_appeals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('suspension_id')->constrained('user_suspensions')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('message');
            $table->string('status', 20)->default('pending')->index();
            $table->text('admin_response')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            $table->index(['suspension_id', 'status']);
        });

        // Satu suspend hanya boleh punya satu banding yang sedang menunggu
        DB::statement("CREATE UNIQUE INDEX suspension_appeals_one_pending ON suspension_appeals (suspension_id) WHERE status = 'pending'");
    }

    public function down(): void
    {
        Schema::dropIfExists('suspension_appeals');
        Schema::dropIfExists('user_suspensions');
    }
};
