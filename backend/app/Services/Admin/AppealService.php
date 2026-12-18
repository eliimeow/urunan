<?php

namespace App\Services\Admin;

use App\Exceptions\ApiException;
use App\Models\SuspensionAppeal;
use App\Models\User;
use App\Models\UserSuspension;
use App\Services\Support\AuditLogger;
use Carbon\CarbonInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class AppealService
{
    /** Jeda sebelum pengguna boleh mengajukan banding lagi setelah ditolak. */
    public const COOLDOWN_DAYS = 7;

    private const PER_PAGE = 15;

    public function __construct(private AuditLogger $audit, private SuspensionService $suspensions)
    {
    }

    /**
     * Yang dilihat pengguna yang disuspend: alasan, tag, admin pelaku, riwayat banding,
     * dan apakah ia boleh mengajukan banding sekarang.
     *
     * @return array<string, mixed>
     */
    public function viewFor(User $user): array
    {
        if ($user->is_active) {
            throw new ApiException('Akun Anda tidak sedang disuspend.', 404);
        }

        $suspension = $user->activeSuspension()->with('admin:id,name')->first();
        if (!$suspension) {
            // Akun nonaktif tanpa catatan suspend (data lama): tidak ada dasar untuk banding
            return ['suspension' => null, 'appeals' => [], 'can_appeal' => false, 'appeal_block' => 'unknown', 'appeal_available_at' => null];
        }

        $eligibility = $this->eligibility($suspension);

        return [
            'suspension' => [
                'tag' => $suspension->tag,
                'reason' => $suspension->reason,
                'is_permanent' => $suspension->is_permanent,
                'suspended_at' => $suspension->created_at,
                'suspended_by' => $suspension->admin?->name,
            ],
            'appeals' => $suspension->appeals()->latest('id')->get(['id', 'message', 'status', 'admin_response', 'reviewed_at', 'created_at']),
            'can_appeal' => $eligibility['allowed'],
            'appeal_block' => $eligibility['block'],
            'appeal_available_at' => $eligibility['available_at'],
        ];
    }

    public function submit(User $user, string $message): SuspensionAppeal
    {
        if ($user->is_active) {
            throw new ApiException('Akun Anda tidak sedang disuspend.', 404);
        }

        return DB::transaction(function () use ($user, $message) {
            $suspension = $user->activeSuspension()->lockForUpdate()->first();
            if (!$suspension) {
                throw new ApiException('Akun ini tidak dapat mengajukan banding.', 403);
            }

            $eligibility = $this->eligibility($suspension);
            if (!$eligibility['allowed']) {
                throw new ApiException($this->blockMessage($eligibility), 403, ['appeal_block' => $eligibility['block']]);
            }

            return SuspensionAppeal::create([
                'suspension_id' => $suspension->id,
                'user_id' => $user->id,
                'message' => $message,
                'status' => SuspensionAppeal::STATUS_PENDING,
            ]);
        });
    }

    /** Tarik kembali banding yang belum diproses. */
    public function withdraw(User $user, int $appealId): void
    {
        $deleted = SuspensionAppeal::where('id', $appealId)
            ->where('user_id', $user->id)
            ->where('status', SuspensionAppeal::STATUS_PENDING)
            ->delete();

        if (!$deleted) {
            throw new ApiException('Banding tidak ditemukan atau sudah diproses.', 404);
        }
    }

    public function list(?string $status): LengthAwarePaginator
    {
        return SuspensionAppeal::with(['user:id,name,email,role', 'suspension.admin:id,name', 'reviewer:id,name'])
            ->when($status !== null, fn ($query) => $query->where('status', $status))
            ->orderByPriority('status', [SuspensionAppeal::STATUS_PENDING])
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    public function review(User $admin, SuspensionAppeal $appeal, string $action, ?string $response): SuspensionAppeal
    {
        return DB::transaction(function () use ($admin, $appeal, $action, $response) {
            $locked = SuspensionAppeal::lockForUpdate()->findOrFail($appeal->id);
            if ($locked->status !== SuspensionAppeal::STATUS_PENDING) {
                throw new ApiException('Banding ini sudah diproses.', 409);
            }

            $newStatus = match ($action) {
                SuspensionAppeal::ACTION_APPROVE => SuspensionAppeal::STATUS_APPROVED,
                SuspensionAppeal::ACTION_REJECT => SuspensionAppeal::STATUS_REJECTED,
                SuspensionAppeal::ACTION_PERMANENT => SuspensionAppeal::STATUS_PERMANENT,
            };

            if ($action === SuspensionAppeal::ACTION_APPROVE) {
                // Mencabut suspend juga menandai banding ini disetujui
                $this->suspensions->lift($admin, User::findOrFail($locked->user_id), $response);
            } else {
                $locked->update([
                    'status' => $newStatus,
                    'admin_response' => $response,
                    'reviewed_by' => $admin->id,
                    'reviewed_at' => now(),
                ]);
                if ($action === SuspensionAppeal::ACTION_PERMANENT) {
                    UserSuspension::whereKey($locked->suspension_id)->update(['is_permanent' => true]);
                }
            }

            $this->audit->record($admin, "appeal.{$action}", $locked, ['status' => SuspensionAppeal::STATUS_PENDING], [
                'status' => $newStatus,
                'admin_response' => $response,
            ]);

            return $locked->fresh(['user:id,name,email,role', 'suspension.admin:id,name', 'reviewer:id,name']);
        });
    }

    /** @return array{allowed: bool, block: ?string, available_at: ?CarbonInterface} */
    private function eligibility(UserSuspension $suspension): array
    {
        if ($suspension->is_permanent) {
            return ['allowed' => false, 'block' => 'permanent', 'available_at' => null];
        }

        $appeals = $suspension->appeals()->get(['status', 'reviewed_at']);
        if ($appeals->contains('status', SuspensionAppeal::STATUS_PENDING)) {
            return ['allowed' => false, 'block' => 'pending', 'available_at' => null];
        }

        $lastRejected = $appeals->where('status', SuspensionAppeal::STATUS_REJECTED)->max('reviewed_at');
        if ($lastRejected) {
            $availableAt = $lastRejected->copy()->addDays(self::COOLDOWN_DAYS);
            if ($availableAt->isFuture()) {
                return ['allowed' => false, 'block' => 'cooldown', 'available_at' => $availableAt];
            }
        }

        return ['allowed' => true, 'block' => null, 'available_at' => null];
    }

    /** @param  array{block: ?string, available_at: ?CarbonInterface}  $eligibility */
    private function blockMessage(array $eligibility): string
    {
        return match ($eligibility['block']) {
            'permanent' => 'Suspend akun ini permanen, sehingga banding tidak dapat diajukan lagi.',
            'pending' => 'Banding Anda sebelumnya masih menunggu keputusan admin.',
            'cooldown' => 'Banding Anda baru saja ditolak. Anda dapat mengajukan banding lagi pada '
                . $eligibility['available_at']->timezone(config('app.timezone'))->format('d M Y H:i') . '.',
            default => 'Banding tidak dapat diajukan.',
        };
    }
}
