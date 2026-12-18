<?php

namespace App\Services\Student;

use App\Exceptions\ApiException;
use App\Models\StudentProfile;
use App\Models\User;
use App\Services\Support\AuditLogger;
use App\Services\Support\FileStorage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class StudentVerificationService
{
    public const ACTION_APPROVE = 'approve';
    public const ACTION_REJECT = 'reject';

    public const ACTIONS = [self::ACTION_APPROVE, self::ACTION_REJECT];

    private const PER_PAGE = 20;

    public function __construct(private FileStorage $files, private AuditLogger $audit)
    {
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
    public function list(?array $statuses): LengthAwarePaginator
    {
        return StudentProfile::with('user:id,name,email,phone,role')
            ->when($statuses !== null, fn ($query) => $query->whereIn('verification_status', $statuses))
            ->orderByPriority('verification_status', [
                StudentProfile::STATUS_PENDING,
                StudentProfile::STATUS_REJECTED,
                StudentProfile::STATUS_APPROVED,
            ])
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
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
        });

        return $profile->fresh('user:id,name,email,role');
    }
}
