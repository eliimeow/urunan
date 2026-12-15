<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('DROP VIEW IF EXISTS v_donor_leaderboard');
        DB::statement(<<<'SQL'
            CREATE VIEW v_donor_leaderboard AS
            SELECT
                ROW_NUMBER() OVER (ORDER BY SUM(d.amount) DESC, MIN(d.paid_at) ASC) AS rank_no,
                u.id            AS user_id,
                u.name          AS donor_name,
                SUM(d.amount)   AS total_donated,
                COUNT(*)        AS donations_count,
                MAX(d.paid_at)  AS last_donated_at
            FROM donations d
            JOIN users u ON u.id = d.user_id
            WHERE d.status = 'paid'
              AND d.is_anonymous = FALSE
            GROUP BY u.id, u.name
        SQL);
    }

    public function down(): void
    {
        DB::statement('DROP VIEW IF EXISTS v_donor_leaderboard');
    }
};
