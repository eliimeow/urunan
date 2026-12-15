<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Campaign;
use App\Models\Disbursement;
use App\Models\Donation;
use App\Models\Report;
use App\Models\StudentProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminController extends Controller
{
    public function stats(): JsonResponse
    {
        return response()->json([
            'pending_students' => StudentProfile::where('verification_status', 'pending')->count(),
            'pending_campaigns' => Campaign::where('status', 'pending_review')->count(),
            'active_campaigns' => Campaign::where('status', 'active')->count(),
            'pending_disbursements' => Disbursement::where('status', 'pending')->count(),
            'open_reports' => Report::whereIn('status', ['open', 'investigating'])->count(),
            'total_donations_paid' => (int) Donation::where('status', 'paid')->sum('amount'),
        ]);
    }

    public function studentProfiles(Request $request): JsonResponse
    {
        $query = StudentProfile::with('user:id,name,email,phone,role')
            ->orderByRaw("CASE verification_status WHEN 'pending' THEN 1 WHEN 'rejected' THEN 2 WHEN 'approved' THEN 3 ELSE 4 END")
            ->orderByDesc('updated_at');

        if ($request->filled('status')) {
            $query->where('verification_status', $request->string('status')->toString());
        }

        return response()->json(['student_profiles' => $query->get()]);
    }

    public function studentDocument(StudentProfile $studentProfile, string $type): StreamedResponse|JsonResponse
    {
        if (!in_array($type, ['ktm', 'selfie'], true)) {
            return response()->json(['message' => 'Tipe dokumen tidak valid.'], 400);
        }

        $path = $type === 'ktm' ? $studentProfile->ktm_path : $studentProfile->selfie_path;
        if (!$path || !Storage::disk('local')->exists($path)) {
            return response()->json(['message' => 'File tidak ditemukan.'], 404);
        }

        return Storage::disk('local')->response($path);
    }

    public function reviewStudent(Request $request, StudentProfile $studentProfile): JsonResponse
    {
        $validated = $request->validate([
            'action' => ['required', 'in:approve,reject'],
            'rejection_reason' => ['required_if:action,reject', 'nullable', 'string', 'max:500'],
        ]);

        $oldStatus = $studentProfile->verification_status;
        $newStatus = $validated['action'] === 'approve' ? 'approved' : 'rejected';

        DB::transaction(function () use ($request, $studentProfile, $validated, $newStatus, $oldStatus) {
            $studentProfile->update([
                'verification_status' => $newStatus,
                'rejection_reason' => $newStatus === 'rejected' ? $validated['rejection_reason'] : null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            if ($newStatus === 'approved' && $studentProfile->user->role === 'donor') {
                $studentProfile->user->update(['role' => 'student']);
            }

            AuditLog::record(
                $request->user()->id,
                "student_profile.{$newStatus}",
                StudentProfile::class,
                $studentProfile->id,
                ['verification_status' => $oldStatus],
                ['verification_status' => $newStatus, 'rejection_reason' => $studentProfile->rejection_reason],
                $request
            );
        });

        return response()->json([
            'message' => $newStatus === 'approved' ? 'Mahasiswa berhasil diverifikasi.' : 'Verifikasi mahasiswa ditolak.',
            'student_profile' => $studentProfile->fresh('user:id,name,email,role'),
        ]);
    }

    public function campaigns(Request $request): JsonResponse
    {
        $query = Campaign::with([
            'category:id,name,slug',
            'user:id,name,email',
            'user.studentProfile:user_id,nim,university,verification_status',
            'documents:id,campaign_id,type,title,mime_type,file_size',
        ])
            ->orderByRaw("CASE status WHEN 'pending_review' THEN 1 WHEN 'active' THEN 2 WHEN 'draft' THEN 3 WHEN 'rejected' THEN 4 WHEN 'completed' THEN 5 WHEN 'closed' THEN 6 ELSE 7 END")
            ->orderByDesc('created_at');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        return response()->json(['campaigns' => $query->get()]);
    }

    public function reviewCampaign(Request $request, Campaign $campaign): JsonResponse
    {
        $validated = $request->validate([
            'action' => ['required', 'in:approve,reject,close,toggle_featured'],
            'rejection_reason' => ['required_if:action,reject', 'nullable', 'string', 'max:500'],
        ]);

        $old = ['status' => $campaign->status, 'is_featured' => $campaign->is_featured];
        $action = $validated['action'];

        if ($action === 'approve') {
            $campaign->update([
                'status' => 'active',
                'rejection_reason' => null,
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
                'published_at' => $campaign->published_at ?? now(),
            ]);
        } elseif ($action === 'reject') {
            $campaign->update([
                'status' => 'rejected',
                'rejection_reason' => $validated['rejection_reason'],
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);
        } elseif ($action === 'close') {
            $campaign->update(['status' => 'closed']);
        } elseif ($action === 'toggle_featured') {
            $campaign->update(['is_featured' => !$campaign->is_featured]);
        }

        AuditLog::record(
            $request->user()->id,
            "campaign.{$action}",
            Campaign::class,
            $campaign->id,
            $old,
            ['status' => $campaign->status, 'is_featured' => $campaign->is_featured],
            $request
        );

        return response()->json([
            'message' => 'Status kampanye berhasil diperbarui.',
            'campaign' => $campaign->fresh(),
        ]);
    }

    public function disbursements(Request $request): JsonResponse
    {
        $query = Disbursement::with([
            'campaign:id,title,slug,user_id,collected_amount',
            'campaign.user:id,name,email',
        ])
            ->orderByRaw("CASE status WHEN 'pending' THEN 1 WHEN 'processed' THEN 2 WHEN 'failed' THEN 3 ELSE 4 END")
            ->orderByDesc('created_at');

        if ($request->filled('status')) {
            $query->where('status', $request->string('status')->toString());
        }

        $items = $query->get()->map(function (Disbursement $d) {
            return [
                'id' => $d->id,
                'campaign_id' => $d->campaign_id,
                'campaign' => $d->campaign,
                'amount' => $d->amount,
                'platform_fee' => $d->platform_fee,
                'bank_name' => $d->bank_name,
                'account_number_masked' => str_repeat('*', max(0, strlen((string) $d->account_number) - 4)) . substr((string) $d->account_number, -4),
                'account_holder' => $d->account_holder,
                'status' => $d->status,
                'proof_path' => $d->proof_path,
                'note' => $d->note,
                'processed_at' => $d->processed_at,
                'created_at' => $d->created_at,
            ];
        });

        return response()->json(['disbursements' => $items]);
    }

    public function processDisbursement(Request $request, Disbursement $disbursement): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:processed,failed'],
            'note' => ['nullable', 'string', 'max:500'],
            'proof' => ['nullable', 'file', 'mimes:jpg,jpeg,png,pdf,webp', 'max:4096'],
        ]);

        $oldStatus = $disbursement->status;
        $proofPath = $disbursement->proof_path;
        if ($request->hasFile('proof')) {
            $proofPath = '/storage/' . $request->file('proof')->store('disbursements/proofs', 'public');
        }

        $disbursement->update([
            'status' => $validated['status'],
            'note' => $validated['note'] ?? $disbursement->note,
            'proof_path' => $proofPath,
            'processed_by' => $request->user()->id,
            'processed_at' => now(),
        ]);

        AuditLog::record(
            $request->user()->id,
            "disbursement.{$validated['status']}",
            Disbursement::class,
            $disbursement->id,
            ['status' => $oldStatus],
            ['status' => $validated['status'], 'proof_path' => $proofPath],
            $request
        );

        return response()->json([
            'message' => 'Pencairan dana berhasil diproses.',
            'disbursement' => $disbursement->fresh(),
        ]);
    }

    public function reports(Request $request): JsonResponse
    {
        $query = Report::with(['campaign:id,title,slug,status'])
            ->orderByRaw("CASE status WHEN 'open' THEN 1 WHEN 'investigating' THEN 2 WHEN 'resolved' THEN 3 WHEN 'dismissed' THEN 4 ELSE 5 END")
            ->orderByDesc('created_at');

        return response()->json(['reports' => $query->get()]);
    }

    public function handleReport(Request $request, Report $report): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:investigating,resolved,dismissed'],
        ]);

        $oldStatus = $report->status;
        $report->update([
            'status' => $validated['status'],
            'handled_by' => $request->user()->id,
            'handled_at' => now(),
        ]);

        AuditLog::record(
            $request->user()->id,
            "report.{$validated['status']}",
            Report::class,
            $report->id,
            ['status' => $oldStatus],
            ['status' => $validated['status']],
            $request
        );

        return response()->json([
            'message' => 'Laporan berhasil diperbarui.',
            'report' => $report->fresh(),
        ]);
    }

    public function auditLogs(): JsonResponse
    {
        $logs = AuditLog::with('user:id,name,email,role')
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        return response()->json(['audit_logs' => $logs]);
    }
}
