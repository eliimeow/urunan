<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Refund sebagian: `amount` tinggal sisanya, jadi yang minimal Rp1.000 adalah nominal sebelum direfund. */
    public function up(): void
    {
        Schema::table('donations', fn (Blueprint $table) => $table->unsignedBigInteger('refunded_amount')->default(0));
        DB::table('donations')->where('status', 'refunded')->update(['refunded_amount' => DB::raw('amount')]);

        $this->replaceAmountCheck('amount > 0 AND refunded_amount >= 0 AND amount + refunded_amount >= 1000');
    }

    public function down(): void
    {
        DB::table('donations')->where('status', '<>', 'refunded')->update(['amount' => DB::raw('amount + refunded_amount')]);
        $this->replaceAmountCheck('amount >= 1000');

        Schema::table('donations', fn (Blueprint $table) => $table->dropColumn('refunded_amount'));
    }

    private function replaceAmountCheck(string $condition): void
    {
        // SQLite (dipakai saat testing) tidak mendukung ADD CONSTRAINT
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement('ALTER TABLE donations DROP CONSTRAINT chk_donation_amount');
            DB::statement("ALTER TABLE donations ADD CONSTRAINT chk_donation_amount CHECK ({$condition})");
        }
    }
};
