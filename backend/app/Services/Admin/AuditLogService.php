<?php

namespace App\Services\Admin;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class AuditLogService
{
    private const PER_PAGE = 20;
    private const EXPORT_CHUNK = 500;
    private const CSV_HEADER = [
        'ID', 'Waktu', 'Admin', 'Email Admin', 'Aksi', 'Objek', 'ID Objek', 'Data Lama', 'Data Baru', 'Alamat IP', 'User Agent',
    ];

    /** @param  array{q?: ?string, action?: ?string, type?: ?string, user_id?: ?int}  $filters */
    public function list(array $filters): LengthAwarePaginator
    {
        return $this->query($filters)->orderByDesc('created_at')->orderByDesc('id')->paginate(self::PER_PAGE);
    }

    /**
     * Pilihan filter, diambil dari log yang benar-benar ada.
     *
     * @return array<string, mixed>
     */
    public function filterOptions(): array
    {
        return [
            'actions' => AuditLog::distinct()->orderBy('action')->pluck('action'),
            'types' => AuditLog::distinct()->orderBy('auditable_type')->pluck('auditable_type'),
            'users' => User::withTrashed()
                ->whereIn('id', AuditLog::whereNotNull('user_id')->select('user_id'))
                ->orderBy('name')
                ->get(['id', 'name', 'email']),
        ];
    }

    /**
     * Tulis seluruh log yang cocok sebagai CSV, bertahap agar hemat memori.
     *
     * @param  resource  $output
     */
    public function writeCsv($output, array $filters): void
    {
        // BOM agar Excel membaca huruf non-ASCII dengan benar
        fwrite($output, "\xEF\xBB\xBF");
        fputcsv($output, self::CSV_HEADER, ',', '"', '');

        foreach ($this->query($filters)->lazyByIdDesc(self::EXPORT_CHUNK) as $log) {
            fputcsv($output, array_map([$this, 'csvCell'], [
                $log->id,
                $log->created_at?->format('Y-m-d H:i:s'),
                $log->user?->name ?? 'System',
                $log->user?->email,
                $log->action,
                class_basename($log->auditable_type),
                $log->auditable_id,
                $this->json($log->old_values),
                $this->json($log->new_values),
                $log->ip_address,
                $log->user_agent,
            ]), ',', '"', '');
        }
    }

    private function query(array $filters): Builder
    {
        $search = $filters['q'] ?? null;

        return AuditLog::with('user:id,name,email,role')
            ->when($filters['action'] ?? null, fn ($query, $action) => $query->where('action', $action))
            ->when($filters['type'] ?? null, fn ($query, $type) => $query->where('auditable_type', $type))
            ->when($filters['user_id'] ?? null, fn ($query, $userId) => $query->where('user_id', $userId))
            ->when($search !== null, fn ($query) => $query->where(fn ($q) => $this->search($q, $search)));
    }

    /** Cocokkan aksi, objek, IP, nama/email admin, atau nomor objek ("4" maupun "#4"). */
    private function search(Builder $query, string $search): void
    {
        $like = '%' . preg_replace('/[!%_]/', '!$0', mb_strtolower($search)) . '%';
        // Bukan backslash: SQLite tidak punya escape bawaan, dan PDO PostgreSQL salah membaca '\'
        $matches = fn (string $column) => "LOWER({$column}) LIKE ? ESCAPE '!'";

        $query->whereRaw($matches('action'), [$like])
            ->orWhereRaw($matches('auditable_type'), [$like])
            ->orWhereRaw($matches('ip_address'), [$like])
            ->orWhereHas('user', fn ($user) => $user->where(fn ($q) => $q
                ->whereRaw($matches('name'), [$like])
                ->orWhereRaw($matches('email'), [$like])));

        // Maksimal 18 digit agar tidak melampaui bigint
        if (preg_match('/^#?(\d{1,18})$/', $search, $match)) {
            $query->orWhere('auditable_id', (int) $match[1]);
        }
    }

    private function json(?array $values): ?string
    {
        return $values === null ? null : json_encode($values, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    /** Cegah teks dari pengguna (misalnya nama "=HYPERLINK(...)") dijalankan sebagai rumus di Excel. */
    private function csvCell(mixed $value): mixed
    {
        return is_string($value) && preg_match('/^[=+\-@\t\r]/', $value) ? "'" . $value : $value;
    }
}
