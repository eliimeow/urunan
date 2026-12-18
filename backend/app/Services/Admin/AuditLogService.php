<?php

namespace App\Services\Admin;

use App\Models\AuditLog;
use App\Models\User;
use App\Services\Support\CsvExporter;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AuditLogService
{
    private const PER_PAGE = 20;

    public function __construct(private CsvExporter $csv)
    {
    }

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

    public function export(array $filters): StreamedResponse
    {
        return $this->csv->download('audit-log', $this->query($filters), [
            'ID' => fn (AuditLog $log) => $log->id,
            'Waktu' => fn (AuditLog $log) => $log->created_at,
            'Admin' => fn (AuditLog $log) => $log->user?->name ?? 'System',
            'Email Admin' => fn (AuditLog $log) => $log->user?->email,
            'Aksi' => fn (AuditLog $log) => $log->action,
            'Objek' => fn (AuditLog $log) => class_basename($log->auditable_type),
            'ID Objek' => fn (AuditLog $log) => $log->auditable_id,
            'Data Lama' => fn (AuditLog $log) => $this->json($log->old_values),
            'Data Baru' => fn (AuditLog $log) => $this->json($log->new_values),
            'Alamat IP' => fn (AuditLog $log) => $log->ip_address,
            'User Agent' => fn (AuditLog $log) => $log->user_agent,
        ]);
    }

    private function query(array $filters): Builder
    {
        $search = $filters['q'] ?? null;

        return AuditLog::with('user:id,name,email,role')
            ->when($filters['action'] ?? null, fn ($query, $action) => $query->where('action', $action))
            ->when($filters['type'] ?? null, fn ($query, $type) => $query->where('auditable_type', $type))
            ->when($filters['user_id'] ?? null, fn ($query, $userId) => $query->where('user_id', $userId))
            ->when($search !== null, fn ($query) => TextSearch::apply(
                $query,
                $search,
                ['action', 'auditable_type', 'ip_address', 'user.name', 'user.email'],
                'auditable_id'
            ));
    }

    private function json(?array $values): ?string
    {
        return $values === null ? null : json_encode($values, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
