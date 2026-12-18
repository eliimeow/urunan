<?php

namespace App\Services\Admin;

use App\Exceptions\ApiException;
use App\Models\User;

/** Mencegah platform kehilangan admin aktif, atau admin mengunci dirinya sendiri. */
class AdminLockoutGuard
{
    /**
     * Lempar error bila aksi (misalnya "men-suspend") mencabut kuasa admin aktif yang tidak boleh hilang.
     * Tidak berlaku bila target bukan admin aktif.
     */
    public function assertCanRemoveAdminPower(User $actor, User $target, string $action): void
    {
        if (!$target->isAdmin() || !$target->is_active) {
            return;
        }
        if ($actor->is($target)) {
            throw new ApiException("Anda tidak dapat {$action} akun sendiri.", 422);
        }
        if (User::where('role', User::ROLE_ADMIN)->where('is_active', true)->count() <= 1) {
            throw new ApiException('Harus ada minimal satu admin aktif.', 422);
        }
    }
}
