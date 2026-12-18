<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const STATUSES = ['draft', 'pending_review', 'active', 'completed', 'closed', 'rejected'];

    /** Suspend kampanye beserta bandingnya; strukturnya sama dengan suspend akun. */
    public function up(): void
    {
        $this->replaceStatusCheck([...self::STATUSES, 'suspended']);

        Schema::create('campaign_suspensions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->cascadeOnDelete();
            $table->foreignId('suspended_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('tag', 30);
            $table->text('reason');
            $table->boolean('is_permanent')->default(false);
            $table->timestamp('lifted_at')->nullable();
            $table->foreignId('lifted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['campaign_id', 'lifted_at']);
        });
        DB::statement('CREATE UNIQUE INDEX campaign_suspensions_one_active ON campaign_suspensions (campaign_id) WHERE lifted_at IS NULL');

        Schema::create('campaign_appeals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('suspension_id')->constrained('campaign_suspensions')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('message');
            $table->string('status', 20)->default('pending')->index();
            $table->text('admin_response')->nullable();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            $table->index(['suspension_id', 'status']);
        });
        DB::statement("CREATE UNIQUE INDEX campaign_appeals_one_pending ON campaign_appeals (suspension_id) WHERE status = 'pending'");
    }

    public function down(): void
    {
        Schema::dropIfExists('campaign_appeals');
        Schema::dropIfExists('campaign_suspensions');

        DB::table('campaigns')->where('status', 'suspended')->update(['status' => 'closed']);
        $this->replaceStatusCheck(self::STATUSES);
    }

    /** SQLite (dipakai saat testing) tidak bisa mengganti CHECK; di sana statusnya sudah ada sejak tabel dibuat. */
    private function replaceStatusCheck(array $statuses): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        $list = implode(', ', array_map(fn ($status) => "'{$status}'", $statuses));
        DB::statement('ALTER TABLE campaigns DROP CONSTRAINT IF EXISTS campaigns_status_check');
        DB::statement("ALTER TABLE campaigns ADD CONSTRAINT campaigns_status_check CHECK (status IN ({$list}))");
    }
};
