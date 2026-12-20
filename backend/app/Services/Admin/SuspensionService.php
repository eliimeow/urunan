<?php

namespace App\Services\Admin;

use App\Exceptions\ApiException;
use App\Models\SuspensionAppeal;
use App\Models\User;
use App\Models\UserSuspension;
use App\Services\Support\AuditLogger;
use Illuminate\Support\Facades\DB;

class SuspensionService
{
    public function __construct(private AuditLogger $audit, private AdminLockoutGuard $guard)
    {
    }

    public function suspend(User $admin, User $user, string $tag, string $reason, bool $permanent): UserSuspension
    {
        return DB::transaction(function () use ($admin, $user, $tag, $reason, $permanent) {
            $this->guard->assertCanRemoveAdminPower($admin, $user, 'men-suspend');

            $locked = User::lockForUpdate()->findOrFail($user->id);
            if (!$locked->is_active) {
                throw new ApiException('Pengguna ini sudah disuspend.', 409);
            }

            $suspension = UserSuspension::create([
                'user_id' => $locked->id,
                'suspended_by' => $admin->id,
                'tag' => $tag,
                'reason' => $reason,
                'is_permanent' => $permanent,
            ]);
            $locked->update(['is_active' => false]);
            // Semua sesi langsung berakhir; satu-satunya jalan masuk adalah halaman banding
            $locked->tokens()->delete();

            $this->audit->record($admin, 'user.suspended', $locked, ['is_active' => true], [
                'is_active' => false,
                'tag' => $tag,
                'reason' => $reason,
                'is_permanent' => $permanent,
            ]);

            return $suspension->load('admin:id,name');
        });
    }

    /** Cabut suspend. Banding yang masih menunggu otomatis dianggap disetujui. */
    public function lift(User $admin, User $user, ?string $note = null): void
    {
        DB::transaction(function () use ($admin, $user, $note) {
            $locked = User::lockForUpdate()->findOrFail($user->id);
            if ($locked->is_active) {
                throw new ApiException('Pengguna ini tidak sedang disuspend.', 409);
            }

            $suspension = $locked->activeSuspension()->first();
            if ($suspension) {
                $suspension->update(['lifted_at' => now(), 'lifted_by' => $admin->id]);
                $suspension->appeals()->where('status', SuspensionAppeal::STATUS_PENDING)->update([
                    'status' => SuspensionAppeal::STATUS_APPROVED,
                    'admin_response' => $note ?: 'Akun diaktifkan kembali oleh admin.',
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => now(),
                ]);
            }

            $locked->update(['is_active' => true]);
            // Token khusus banding tidak boleh berubah menjadi sesi penuh
            $locked->tokens()->where('name', 'appeal')->delete();

            $this->audit->record($admin, 'user.unsuspended', $locked, ['is_active' => false], ['is_active' => true]);
        });
    }
}
