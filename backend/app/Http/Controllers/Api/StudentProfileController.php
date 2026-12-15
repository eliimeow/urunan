<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Disbursement;
use App\Models\StudentProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StudentProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $profile = $request->user()->studentProfile;

        return response()->json([
            'profile' => $profile,
        ]);
    }

    public function submit(Request $request): JsonResponse
    {
        $user = $request->user();
        $existing = $user->studentProfile;

        $validated = $request->validate([
            'nim' => ['required', 'string', 'max:30'],
            'university' => [
                'required',
                'string',
                'max:150',
                Rule::unique('student_profiles', 'university')
                    ->where(fn ($q) => $q->where('nim', $request->input('nim')))
                    ->ignore($existing?->id),
            ],
            'faculty' => ['nullable', 'string', 'max:150'],
            'major' => ['required', 'string', 'max:150'],
            'entry_year' => ['nullable', 'integer', 'min:1990', 'max:' . (date('Y') + 1)],
            'campus_email' => ['nullable', 'email', 'max:190'],
            'bank_name' => ['required', 'string', 'max:60'],
            'account_number' => ['required', 'string', 'max:60'],
            'account_holder' => ['required', 'string', 'max:120'],
            'ktm' => [$existing ? 'nullable' : 'required', 'image', 'max:4096'],
            'selfie' => [$existing ? 'nullable' : 'required', 'image', 'max:4096'],
        ]);

        $ktmPath = $existing?->ktm_path;
        if ($request->hasFile('ktm')) {
            $ktmPath = $request->file('ktm')->store("private/student-kyc/{$user->id}", 'local');
        }

        $selfiePath = $existing?->selfie_path;
        if ($request->hasFile('selfie')) {
            $selfiePath = $request->file('selfie')->store("private/student-kyc/{$user->id}", 'local');
        }

        $profile = StudentProfile::updateOrCreate(
            ['user_id' => $user->id],
            [
                'nim' => $validated['nim'],
                'university' => $validated['university'],
                'faculty' => $validated['faculty'] ?? null,
                'major' => $validated['major'],
                'entry_year' => $validated['entry_year'] ?? null,
                'campus_email' => $validated['campus_email'] ?? null,
                'ktm_path' => $ktmPath,
                'selfie_path' => $selfiePath,
                'bank_name' => $validated['bank_name'],
                'account_number' => $validated['account_number'],
                'account_holder' => $validated['account_holder'],
                'verification_status' => 'pending',
                'rejection_reason' => null,
                'reviewed_by' => null,
                'reviewed_at' => null,
            ]
        );

        return response()->json([
            'message' => 'Pengajuan verifikasi mahasiswa berhasil dikirim.',
            'profile' => $profile,
        ]);
    }

    public function requestDisbursement(Request $request, Campaign $campaign): JsonResponse
    {
        $user = $request->user();
        if ($campaign->user_id !== $user->id) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $profile = $user->studentProfile;
        if (!$profile || $profile->verification_status !== 'approved') {
            return response()->json(['message' => 'Profil mahasiswa belum terverifikasi.'], 403);
        }

        if (empty($profile->bank_name) || empty($profile->account_number) || empty($profile->account_holder)) {
            return response()->json(['message' => 'Data rekening bank pada profil mahasiswa belum lengkap.'], 422);
        }

        $alreadyDisbursed = Disbursement::where('campaign_id', $campaign->id)
            ->whereIn('status', ['pending', 'processed'])
            ->sum('amount');

        $available = max(0, $campaign->collected_amount - $alreadyDisbursed);

        $validated = $request->validate([
            'amount' => ['required', 'integer', 'min:10000', 'max:' . max(10000, $available)],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        if ($validated['amount'] > $available) {
            return response()->json([
                'message' => "Saldo tersedia untuk dicairkan hanya Rp " . number_format($available, 0, ',', '.'),
            ], 422);
        }

        $disbursement = Disbursement::create([
            'campaign_id' => $campaign->id,
            'amount' => $validated['amount'],
            'platform_fee' => 0,
            'bank_name' => $profile->bank_name,
            'account_number' => $profile->account_number,
            'account_holder' => $profile->account_holder,
            'status' => 'pending',
            'note' => $validated['note'] ?? null,
        ]);

        return response()->json([
            'message' => 'Permintaan pencairan dana berhasil diajukan.',
            'disbursement' => $disbursement,
        ], 201);
    }
}
