<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Pengaturan privasi donatur; berlaku untuk semua donasinya, termasuk yang sudah lewat. */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('hide_name')->default(false);
            $table->boolean('hide_from_leaderboard')->default(false);
        });

        $this->recreateView(', u.hide_name', 'AND u.hide_from_leaderboard = FALSE');
    }

    public function down(): void
    {
        $this->recreateView();
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['hide_name', 'hide_from_leaderboard']));
    }

    private function recreateView(string $column = '', string $condition = ''): void
    {
        DB::statement('DROP VIEW IF EXISTS v_donor_leaderboard');
        DB::statement(<<<SQL
            CREATE VIEW v_donor_leaderboard AS
            SELECT
                ROW_NUMBER() OVER (ORDER BY SUM(d.amount) DESC, MIN(d.paid_at) ASC) AS rank_no,
                u.id            AS user_id,
                u.name          AS donor_name,
                SUM(d.amount)   AS total_donated,
                COUNT(*)        AS donations_count,
                MAX(d.paid_at)  AS last_donated_at
                {$column}
            FROM donations d
            JOIN users u ON u.id = d.user_id
            WHERE d.status = 'paid'
              AND d.is_anonymous = FALSE
              {$condition}
            GROUP BY u.id, u.name {$column}
        SQL);
    }
};
