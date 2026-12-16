<?php

namespace App\Http\Controllers\Api\Student;

use App\Http\Controllers\Controller;
use App\Http\Requests\Student\SubmitStudentProfileRequest;
use App\Services\Student\StudentVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentProfileController extends Controller
{
    public function __construct(private StudentVerificationService $verification)
    {
    }

    public function show(Request $request): JsonResponse
    {
        return response()->json(['profile' => $request->user()->studentProfile]);
    }

    public function submit(SubmitStudentProfileRequest $request): JsonResponse
    {
        $profile = $this->verification->submit(
            $request->user(),
            $request->validated(),
            $request->file('ktm'),
            $request->file('selfie')
        );

        return response()->json([
            'message' => 'Pengajuan verifikasi mahasiswa berhasil dikirim.',
            'profile' => $profile,
        ]);
    }
}
