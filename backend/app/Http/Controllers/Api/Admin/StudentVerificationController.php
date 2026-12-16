<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReviewStudentRequest;
use App\Models\StudentProfile;
use App\Services\Student\StudentVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StudentVerificationController extends Controller
{
    public function __construct(private StudentVerificationService $verification)
    {
    }

    public function index(Request $request): JsonResponse
    {
        return $this->paginated('student_profiles', $this->verification->list($this->filter($request, 'status')));
    }

    public function document(StudentProfile $studentProfile, string $type): StreamedResponse
    {
        return $this->verification->documentResponse($studentProfile, $type);
    }

    public function review(ReviewStudentRequest $request, StudentProfile $studentProfile): JsonResponse
    {
        $data = $request->validated();
        $profile = $this->verification->review(
            $studentProfile,
            $request->user(),
            $data['action'],
            $data['rejection_reason'] ?? null
        );

        return response()->json([
            'message' => $profile->isApproved() ? 'Mahasiswa berhasil diverifikasi.' : 'Verifikasi mahasiswa ditolak.',
            'student_profile' => $profile,
        ]);
    }
}
