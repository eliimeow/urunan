<?php

namespace App\Services\Admin;

use App\Exceptions\ApiException;
use App\Models\User;

/** Mencegah platform kehilangan admin aktif, atau admin mengunci dirinya sendiri. */
class AdminLockoutGuard
{
    /**
     * Lempar error bila aksi (misalnya "men-suspend") mencabut kuasa admin aktif yang tidak boleh hilang.
     * Tidak berlaku bila target bukan admin aktif. Panggil di dalam transaksi yang sama dengan aksinya.
     */
    public function assertCanRemoveAdminPower(User $actor, User $target, string $action): void
    {
        if (!$target->isAdmin() || !$target->is_active) {
            return;
        }
        if ($actor->is($target)) {
            throw new ApiException("Anda tidak dapat {$action} akun sendiri.", 422);
        }
        // Dikunci agar dua admin yang saling mencabut pada saat bersamaan tidak sama-sama lolos
        $activeAdmins = User::where('role', User::ROLE_ADMIN)->where('is_active', true)->orderBy('id')->lockForUpdate()->pluck('id');
        if ($activeAdmins->count() <= 1) {
            throw new ApiException('Harus ada minimal satu admin aktif.', 422);
        }
    }
}
