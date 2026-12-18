<?php

namespace App\Services\Admin;

use App\Exceptions\ApiException;
use App\Models\User;
use App\Services\Support\AuditLogger;
use App\Services\Support\CsvExporter;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpFoundation\StreamedResponse;

class UserManagementService
{
    private const PER_PAGE = 15;

    /** Kolom yang boleh diubah admin; password ditangani terpisah dan tidak pernah masuk audit log. */
    private const AUDITED = ['name', 'email', 'phone', 'role'];

    public function __construct(private AuditLogger $audit, private AdminLockoutGuard $guard, private CsvExporter $csv)
    {
    }

    public function list(?string $search, ?string $role, ?string $status): LengthAwarePaginator
    {
        return $this->query($search, $role, $status)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    public function export(?string $search, ?string $role, ?string $status): StreamedResponse
    {
        return $this->csv->download('pengguna', $this->query($search, $role, $status), [
            'ID' => fn (User $user) => $user->id,
            'Nama' => fn (User $user) => $user->name,
            'Email' => fn (User $user) => $user->email,
            'Telepon' => fn (User $user) => $user->phone,
            'Peran' => fn (User $user) => $user->role,
            'Status' => fn (User $user) => $user->is_active ? 'active' : 'suspended',
            'Jumlah Kampanye' => fn (User $user) => $user->campaigns_count,
            'Jumlah Donasi' => fn (User $user) => $user->donations_count,
            'Tag Suspend' => fn (User $user) => $user->activeSuspension?->tag,
            'Alasan Suspend' => fn (User $user) => $user->activeSuspension?->reason,
            'Terdaftar' => fn (User $user) => $user->created_at,
        ]);
    }

    private function query(?string $search, ?string $role, ?string $status): Builder
    {
        return User::query()
            ->with('activeSuspension.admin:id,name')
            ->withCount(['campaigns', 'donations'])
            ->when($search !== null, function ($query) use ($search) {
                $like = '%' . addcslashes(mb_strtolower($search), '\\%_') . '%';
                $query->where(fn ($q) => $q
                    ->whereRaw('LOWER(name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(email) LIKE ?', [$like]));
            })
            ->when($role !== null, fn ($query) => $query->where('role', $role))
            ->when($status !== null, fn ($query) => $query->where('is_active', $status === 'active'));
    }

    /** @param  array<string, mixed>  $data  Data tervalidasi dari StoreUserRequest */
    public function create(User $admin, array $data): User
    {
        return DB::transaction(function () use ($admin, $data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'role' => $data['role'],
                'is_active' => true,
                'password' => Hash::make($data['password']),
                // Akun dibuat admin dianggap sudah terverifikasi
                'email_verified_at' => now(),
            ]);

            $this->audit->record($admin, 'user.created', $user, null, $user->only(self::AUDITED));

            return $user->loadCount(['campaigns', 'donations']);
        });
    }

    /** @param  array<string, mixed>  $data  Data tervalidasi dari UpdateUserRequest */
    public function update(User $admin, User $user, array $data): User
    {
        if (isset($data['role']) && $data['role'] !== User::ROLE_ADMIN) {
            $this->guard->assertCanRemoveAdminPower($admin, $user, 'menurunkan peran');
        }

        return DB::transaction(function () use ($admin, $user, $data) {
            $user = User::lockForUpdate()->findOrFail($user->id);
            $old = $user->only(self::AUDITED);

            $changes = array_intersect_key($data, array_flip(self::AUDITED));
            $passwordChanged = !empty($data['password']);
            if ($passwordChanged) {
                $changes['password'] = Hash::make($data['password']);
            }

            $user->update($changes);

            // Sesi lama tidak boleh tetap berlaku setelah password diganti
            if ($passwordChanged) {
                $user->tokens()->delete();
            }

            $new = $user->only(self::AUDITED);
            if ($passwordChanged) {
                $new['password_changed'] = true;
            }
            $this->audit->record($admin, 'user.updated', $user, $old, $new);

            return $user->loadCount(['campaigns', 'donations']);
        });
    }

    public function delete(User $admin, User $user): void
    {
        if ($admin->is($user)) {
            throw new ApiException('Anda tidak dapat menghapus akun sendiri.', 422);
        }
        $this->guard->assertCanRemoveAdminPower($admin, $user, 'menghapus');
        if ($user->campaigns()->exists() || $user->donations()->exists()) {
            throw new ApiException('Pengguna ini punya kampanye atau donasi, jadi tidak dapat dihapus. Suspend saja akunnya.', 409);
        }

        DB::transaction(function () use ($admin, $user) {
            $this->audit->record($admin, 'user.deleted', $user, $user->only(self::AUDITED));
            $user->tokens()->delete();
            $user->delete();
        });
    }
}
