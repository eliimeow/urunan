<?php

namespace App\Services\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

/** Mencatat tindakan admin beserta IP dan user agent dari request yang sedang berjalan. */
class AuditLogger
{
    public function record(User $actor, string $action, Model $subject, ?array $oldValues = null, ?array $newValues = null): AuditLog
    {
        $request = request();

        return AuditLog::create([
            'user_id' => $actor->id,
            'action' => $action,
            'auditable_type' => $subject::class,
            'auditable_id' => $subject->getKey(),
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
            'created_at' => now(),
        ]);
    }
}
