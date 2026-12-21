<?php

namespace App\Services\Admin;

use App\Exceptions\ApiException;
use App\Models\SuspensionAppeal;
use App\Models\User;
use App\Models\UserSuspension;
use App\Services\Support\AppealAttachments;
use App\Services\Support\AppealRules;
use App\Services\Support\AuditLogger;
use App\Services\Support\CsvExporter;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AppealService
{
    private const PER_PAGE = 15;

    public function __construct(
        private AuditLogger $audit,
        private SuspensionService $suspensions,
        private AppealRules $rules,
        private AppealAttachments $attachments,
        private CsvExporter $csv,
    ) {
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

        $appeals = $suspension->appeals()->latest('id')
            ->get(['id', 'message', 'attachments', 'status', 'admin_response', 'reviewed_at', 'created_at']);

        return [
            'suspension' => [
                'tag' => $suspension->tag,
                'reason' => $suspension->reason,
                'is_permanent' => $suspension->is_permanent,
                'suspended_at' => $suspension->created_at,
                'suspended_by' => $suspension->admin?->name,
            ],
            'appeals' => $appeals,
        ] + $this->rules->eligibility($suspension->is_permanent, $appeals);
    }

    /** @param  UploadedFile[]  $files */
    public function submit(User $user, string $message, array $files): SuspensionAppeal
    {
        if ($user->is_active) {
            throw new ApiException('Akun Anda tidak sedang disuspend.', 404);
        }

        return DB::transaction(function () use ($user, $message, $files) {
            $suspension = $user->activeSuspension()->lockForUpdate()->first();
            if (!$suspension) {
                throw new ApiException('Akun ini tidak dapat mengajukan banding.', 403);
            }

            $this->rules->ensureCanAppeal($suspension->is_permanent, $suspension->appeals()->get());

            return SuspensionAppeal::create([
                'suspension_id' => $suspension->id,
                'user_id' => $user->id,
                'message' => $message,
                'attachments' => $this->attachments->store($files),
                'status' => SuspensionAppeal::STATUS_PENDING,
            ]);
        });
    }

    /** Tarik kembali banding yang belum diproses. */
    public function withdraw(User $user, int $appealId): void
    {
        DB::transaction(function () use ($user, $appealId) {
            $appeal = SuspensionAppeal::where('id', $appealId)
                ->where('user_id', $user->id)
                ->where('status', SuspensionAppeal::STATUS_PENDING)
                ->lockForUpdate()
                ->first();
            if (!$appeal) {
                throw new ApiException('Banding tidak ditemukan atau sudah diproses.', 404);
            }

            $this->attachments->deleteWithAppeal($appeal);
        });
    }

    /** @param  string[]|null  $statuses */
    public function list(?array $statuses, ?string $tag = null, ?string $search = null): LengthAwarePaginator
    {
        return $this->query($statuses, $tag, $search)
            ->orderByPriority('status', [SuspensionAppeal::STATUS_PENDING])
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /** @param  string[]|null  $statuses */
    public function export(?array $statuses, ?string $tag = null, ?string $search = null): StreamedResponse
    {
        return $this->csv->download('banding-akun', $this->query($statuses, $tag, $search), [
            'ID' => fn (SuspensionAppeal $row) => $row->id,
            'Nama' => fn (SuspensionAppeal $row) => $row->user?->name,
            'Email' => fn (SuspensionAppeal $row) => $row->user?->email,
            'Tag Suspend' => fn (SuspensionAppeal $row) => $row->suspension?->tag,
            'Alasan Suspend' => fn (SuspensionAppeal $row) => $row->suspension?->reason,
            'Permanen' => fn (SuspensionAppeal $row) => $row->suspension?->is_permanent,
            'Disuspend Oleh' => fn (SuspensionAppeal $row) => $row->suspension?->admin?->name,
            'Pesan Banding' => fn (SuspensionAppeal $row) => $row->message,
            'Status' => fn (SuspensionAppeal $row) => $row->status,
            'Tanggapan Admin' => fn (SuspensionAppeal $row) => $row->admin_response,
            'Diputuskan Oleh' => fn (SuspensionAppeal $row) => $row->reviewer?->name,
            'Diajukan' => fn (SuspensionAppeal $row) => $row->created_at,
            'Diputuskan' => fn (SuspensionAppeal $row) => $row->reviewed_at,
        ]);
    }

    /** @param  string[]|null  $statuses */
    private function query(?array $statuses, ?string $tag, ?string $search): Builder
    {
        return SuspensionAppeal::with(['user:id,name,email,role', 'suspension.admin:id,name', 'reviewer:id,name'])
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->when($tag !== null, fn ($query) => $query->whereHas('suspension', fn ($q) => $q->where('tag', $tag)))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, [
                'message',
                'user.name',
                'user.email',
                'suspension.reason',
            ]));
    }

    public function review(User $admin, SuspensionAppeal $appeal, string $action, ?string $response): SuspensionAppeal
    {
        return DB::transaction(function () use ($admin, $appeal, $action, $response) {
            // Urutan kunci selalu pengguna lalu banding, sama dengan lift(), agar tidak deadlock
            User::whereKey($appeal->user_id)->lockForUpdate()->first();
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
}
