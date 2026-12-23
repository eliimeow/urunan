<?php

namespace App\Services\Student;

use App\Exceptions\ApiException;
use App\Models\StudentProfile;
use App\Models\User;
use App\Services\Notification\NotificationService;
use App\Services\Support\AuditLogger;
use App\Services\Support\CsvExporter;
use App\Services\Support\FileStorage;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StudentVerificationService
{
    public const ACTION_APPROVE = 'approve';
    public const ACTION_REJECT = 'reject';

    public const ACTIONS = [self::ACTION_APPROVE, self::ACTION_REJECT];

    private const PER_PAGE = 20;

    public function __construct(
        private FileStorage $files,
        private AuditLogger $audit,
        private CsvExporter $csv,
        private NotificationService $notifications,
    ) {
    }

    /**
     * Ajukan atau ajukan ulang verifikasi. File lama dipertahankan bila tidak diganti.
     *
     * @param  array<string, mixed>  $data  Data tervalidasi dari SubmitStudentProfileRequest
     */
    public function submit(User $user, array $data, ?UploadedFile $ktm, ?UploadedFile $selfie): StudentProfile
    {
        $existing = $user->studentProfile;
        $directory = "student-kyc/{$user->id}";

        return DB::transaction(function () use ($user, $data, $ktm, $selfie, $existing, $directory) {
            $profile = StudentProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'nim' => $data['nim'],
                    'university' => $data['university'],
                    'faculty' => $data['faculty'] ?? null,
                    'major' => $data['major'],
                    'entry_year' => $data['entry_year'] ?? null,
                    'campus_email' => $data['campus_email'] ?? null,
                    'ktm_path' => $ktm ? $this->files->storePrivate($ktm, $directory) : $existing?->ktm_path,
                    'selfie_path' => $selfie ? $this->files->storePrivate($selfie, $directory) : $existing?->selfie_path,
                    'bank_name' => $data['bank_name'],
                    'account_number' => $data['account_number'],
                    'account_holder' => $data['account_holder'],
                    'verification_status' => StudentProfile::STATUS_PENDING,
                    'rejection_reason' => null,
                    'reviewed_by' => null,
                    'reviewed_at' => null,
                ]
            );

            // File yang diganti tidak dibiarkan menumpuk di database
            if ($ktm) {
                $this->files->deletePrivate($existing?->ktm_path);
            }
            if ($selfie) {
                $this->files->deletePrivate($existing?->selfie_path);
            }

            return $profile;
        });
    }

    /** @param  string[]|null  $statuses */
    public function list(?array $statuses, ?string $university = null, ?string $search = null): LengthAwarePaginator
    {
        return $this->query($statuses, $university, $search)
            ->orderByPriority('verification_status', [
                StudentProfile::STATUS_PENDING,
                StudentProfile::STATUS_REJECTED,
                StudentProfile::STATUS_APPROVED,
            ])
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /** @param  string[]|null  $statuses */
    public function export(?array $statuses, ?string $university = null, ?string $search = null): StreamedResponse
    {
        return $this->csv->download('verifikasi-mahasiswa', $this->query($statuses, $university, $search), [
            'ID' => fn (StudentProfile $row) => $row->id,
            'Nama' => fn (StudentProfile $row) => $row->user?->name,
            'Email' => fn (StudentProfile $row) => $row->user?->email,
            'Telepon' => fn (StudentProfile $row) => $row->user?->phone,
            'NIM' => fn (StudentProfile $row) => $row->nim,
            'Universitas' => fn (StudentProfile $row) => $row->university,
            'Fakultas' => fn (StudentProfile $row) => $row->faculty,
            'Jurusan' => fn (StudentProfile $row) => $row->major,
            'Angkatan' => fn (StudentProfile $row) => $row->entry_year,
            'Email Kampus' => fn (StudentProfile $row) => $row->campus_email,
            'Status' => fn (StudentProfile $row) => $row->verification_status,
            'Alasan Penolakan' => fn (StudentProfile $row) => $row->rejection_reason,
            'Diajukan' => fn (StudentProfile $row) => $row->created_at,
            'Ditinjau' => fn (StudentProfile $row) => $row->reviewed_at,
        ]);
    }

    /** Pilihan filter, diambil dari pengajuan yang benar-benar ada. */
    public function universities(): Collection
    {
        return StudentProfile::distinct()->orderBy('university')->pluck('university');
    }

    /** @param  string[]|null  $statuses */
    private function query(?array $statuses, ?string $university, ?string $search): Builder
    {
        return StudentProfile::with('user:id,name,email,phone,role')
            ->when($statuses !== null, fn ($query) => $query->whereIn('verification_status', $statuses))
            ->when($university !== null, fn ($query) => $query->where('university', $university))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, [
                'nim',
                'university',
                'major',
                'user.name',
                'user.email',
            ]));
    }

    public function documentResponse(StudentProfile $profile, string $type): Response
    {
        return $this->files->privateResponse(match ($type) {
            'ktm' => $profile->ktm_path,
            'selfie' => $profile->selfie_path,
            default => throw new ApiException('Tipe dokumen tidak valid.', 400),
        });
    }

    public function review(StudentProfile $profile, User $admin, string $action, ?string $rejectionReason): StudentProfile
    {
        $approved = $action === self::ACTION_APPROVE;
        $oldStatus = $profile->verification_status;
        $newStatus = $approved ? StudentProfile::STATUS_APPROVED : StudentProfile::STATUS_REJECTED;

        DB::transaction(function () use ($profile, $admin, $approved, $rejectionReason, $oldStatus, $newStatus) {
            $profile->update([
                'verification_status' => $newStatus,
                'rejection_reason' => $approved ? null : $rejectionReason,
                'reviewed_by' => $admin->id,
                'reviewed_at' => now(),
            ]);

            if ($approved && $profile->user->role === User::ROLE_DONOR) {
                $profile->user->update(['role' => User::ROLE_STUDENT]);
            }

            $this->audit->record(
                $admin,
                "student_profile.{$newStatus}",
                $profile,
                ['verification_status' => $oldStatus],
                ['verification_status' => $newStatus, 'rejection_reason' => $profile->rejection_reason]
            );
            if ($oldStatus !== $newStatus) {
                $this->notifications->verificationReviewed($profile);
            }
        });

        return $profile->fresh('user:id,name,email,role');
    }
}
