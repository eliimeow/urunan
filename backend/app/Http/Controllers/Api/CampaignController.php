<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\CampaignDocument;
use App\Models\CampaignUpdate;
use App\Models\Category;
use App\Models\Donation;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CampaignController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json([
            'categories' => Category::where('is_active', true)->orderBy('id')->get(),
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Campaign::with([
            'category:id,name,slug,icon',
            'user:id,name,avatar',
            'user.studentProfile:user_id,university,major,verification_status',
        ])->whereIn('status', ['active', 'completed']);

        if ($request->filled('category')) {
            $slug = $request->string('category')->toString();
            $query->whereHas('category', fn ($q) => $q->where('slug', $slug));
        }

        if ($request->filled('search')) {
            $search = trim($request->string('search')->toString());
            if ($search !== '') {
                $needle = '%' . mb_strtolower($search) . '%';
                $query->where(function ($q) use ($needle) {
                    $q->whereRaw('LOWER(title) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(short_description) LIKE ?', [$needle]);
                });
            }
        }

        if ($request->boolean('featured')) {
            $query->where('is_featured', true);
        }

        $campaigns = $query
            ->orderByDesc('is_featured')
            ->orderByDesc('published_at')
            ->paginate(12);

        return response()->json($campaigns);
    }

    public function leaderboard(Request $request): JsonResponse
    {
        $period = $request->string('period', 'all')->toString();

        if ($period === 'month') {
            $start = now()->startOfMonth();
            $end = now()->endOfMonth();

            $rows = DB::table('donations as d')
                ->join('users as u', 'u.id', '=', 'd.user_id')
                ->where('d.status', 'paid')
                ->where('d.is_anonymous', false)
                ->whereBetween('d.paid_at', [$start, $end])
                ->groupBy('u.id', 'u.name')
                ->selectRaw('u.id as user_id, u.name as donor_name, SUM(d.amount) as total_donated, COUNT(*) as donations_count, MAX(d.paid_at) as last_donated_at')
                ->orderByDesc('total_donated')
                ->orderByRaw('MIN(d.paid_at) ASC')
                ->limit(20)
                ->get()
                ->values()
                ->map(function ($row, $idx) {
                    $row->rank_no = $idx + 1;
                    return $row;
                });

            return response()->json(['period' => 'month', 'leaderboard' => $rows]);
        }

        $rows = DB::table('v_donor_leaderboard')
            ->where('rank_no', '<=', 20)
            ->orderBy('rank_no')
            ->get();

        return response()->json(['period' => 'all', 'leaderboard' => $rows]);
    }

    public function show(string $slug): JsonResponse
    {
        $campaign = Campaign::with([
            'category:id,name,slug,icon',
            'user:id,name,avatar',
            'user.studentProfile:user_id,university,faculty,major,verification_status',
            'updates',
            'documents:id,campaign_id,type,title,mime_type,file_size,created_at',
        ])->where('slug', $slug)->firstOrFail();

        $donations = Donation::with('user:id,name,avatar')
            ->where('campaign_id', $campaign->id)
            ->where('status', 'paid')
            ->orderByDesc('paid_at')
            ->limit(30)
            ->get()
            ->map(function (Donation $donation) {
                return [
                    'id' => $donation->id,
                    'donor_name' => $donation->is_anonymous ? 'Hamba Allah' : ($donation->user->name ?? 'Donatur'),
                    'is_anonymous' => $donation->is_anonymous,
                    'amount' => $donation->amount,
                    'message' => $donation->message,
                    'paid_at' => $donation->paid_at,
                ];
            });

        return response()->json([
            'campaign' => $campaign,
            'recent_donations' => $donations,
        ]);
    }

    public function report(Request $request, Campaign $campaign): JsonResponse
    {
        $validated = $request->validate([
            'reporter_name' => ['nullable', 'string', 'max:120'],
            'reporter_email' => ['nullable', 'email', 'max:190'],
            'reason' => ['required', 'in:fraud,false_info,inappropriate,duplicate,other'],
            'detail' => ['nullable', 'string', 'max:2000'],
        ]);

        $report = Report::create([
            'campaign_id' => $campaign->id,
            'reporter_name' => $validated['reporter_name'] ?? $request->user()?->name,
            'reporter_email' => $validated['reporter_email'] ?? $request->user()?->email,
            'reason' => $validated['reason'],
            'detail' => $validated['detail'] ?? null,
            'status' => 'open',
        ]);

        return response()->json([
            'message' => 'Laporan berhasil dikirim dan akan ditinjau oleh admin.',
            'report' => $report,
        ], 201);
    }

    public function myCampaigns(Request $request): JsonResponse
    {
        $campaigns = Campaign::with([
            'category:id,name,slug',
            'documents:id,campaign_id,type,title,mime_type,file_size,created_at',
            'disbursements:id,campaign_id,amount,platform_fee,bank_name,account_holder,status,proof_path,note,processed_at,created_at',
        ])
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['campaigns' => $campaigns]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->studentProfile;

        if (!$user->isAdmin() && (!$profile || $profile->verification_status !== 'approved')) {
            return response()->json([
                'message' => 'Profil mahasiswa Anda harus diverifikasi terlebih dahulu sebelum membuat kampanye.',
            ], 403);
        }

        $validated = $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:160'],
            'short_description' => ['required', 'string', 'max:300'],
            'story' => ['required', 'string'],
            'target_amount' => ['required', 'integer', 'min:10000'],
            'deadline_at' => ['required', 'date', 'after:today'],
            'cover_image' => ['nullable', 'image', 'max:4096'],
            'submit_for_review' => ['sometimes', 'boolean'],
        ]);

        $coverPath = null;
        if ($request->hasFile('cover_image')) {
            $coverPath = $request->file('cover_image')->store('campaigns/covers', 'public');
        }

        $baseSlug = Str::slug($validated['title']);
        $slug = $baseSlug . '-' . Str::lower(Str::random(5));

        $campaign = Campaign::create([
            'user_id' => $user->id,
            'category_id' => $validated['category_id'],
            'title' => $validated['title'],
            'slug' => $slug,
            'short_description' => $validated['short_description'],
            'story' => $validated['story'],
            'cover_image' => $coverPath ? '/storage/' . $coverPath : null,
            'target_amount' => $validated['target_amount'],
            'deadline_at' => $validated['deadline_at'],
            'status' => $request->boolean('submit_for_review', true) ? 'pending_review' : 'draft',
        ]);

        return response()->json([
            'message' => 'Kampanye berhasil dibuat.',
            'campaign' => $campaign->load('category:id,name,slug'),
        ], 201);
    }

    public function update(Request $request, Campaign $campaign): JsonResponse
    {
        if ($campaign->user_id !== $request->user()->id && !$request->user()->isAdmin()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $validated = $request->validate([
            'category_id' => ['sometimes', 'exists:categories,id'],
            'title' => ['sometimes', 'string', 'max:160'],
            'short_description' => ['sometimes', 'string', 'max:300'],
            'story' => ['sometimes', 'string'],
            'target_amount' => ['sometimes', 'integer', 'min:10000'],
            'deadline_at' => ['sometimes', 'date', 'after:today'],
            'cover_image' => ['nullable', 'image', 'max:4096'],
        ]);

        if ($request->hasFile('cover_image')) {
            $coverPath = $request->file('cover_image')->store('campaigns/covers', 'public');
            $validated['cover_image'] = '/storage/' . $coverPath;
        }

        if ($campaign->status === 'rejected') {
            $validated['status'] = 'pending_review';
            $validated['rejection_reason'] = null;
        }

        $campaign->update($validated);

        return response()->json([
            'message' => 'Kampanye berhasil diperbarui.',
            'campaign' => $campaign->fresh(),
        ]);
    }

    public function submitForReview(Request $request, Campaign $campaign): JsonResponse
    {
        if ($campaign->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        if (!in_array($campaign->status, ['draft', 'rejected'], true)) {
            return response()->json(['message' => 'Hanya kampanye draft atau ditolak yang dapat diajukan ulang.'], 422);
        }

        $campaign->update([
            'status' => 'pending_review',
            'rejection_reason' => null,
        ]);

        return response()->json([
            'message' => 'Kampanye diajukan untuk ditinjau admin.',
            'campaign' => $campaign->fresh(),
        ]);
    }

    public function uploadDocument(Request $request, Campaign $campaign): JsonResponse
    {
        if ($campaign->user_id !== $request->user()->id && !$request->user()->isAdmin()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $validated = $request->validate([
            'type' => ['required', 'in:medical,receipt,supporting,other'],
            'title' => ['nullable', 'string', 'max:150'],
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf,webp', 'max:5120'],
        ]);

        $file = $request->file('file');
        $path = $file->store("private/campaign-documents/{$campaign->id}", 'local');

        $doc = CampaignDocument::create([
            'campaign_id' => $campaign->id,
            'type' => $validated['type'],
            'title' => $validated['title'] ?? $file->getClientOriginalName(),
            'file_path' => $path,
            'mime_type' => $file->getClientMimeType(),
            'file_size' => $file->getSize(),
        ]);

        return response()->json([
            'message' => 'Dokumen pendukung berhasil diunggah.',
            'document' => $doc,
        ], 201);
    }

    public function downloadDocument(Request $request, CampaignDocument $document): StreamedResponse|JsonResponse
    {
        $campaign = $document->campaign;
        $user = $request->user();

        if ($campaign->user_id !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        if (!Storage::disk('local')->exists($document->file_path)) {
            return response()->json(['message' => 'File tidak ditemukan.'], 404);
        }

        return Storage::disk('local')->response($document->file_path);
    }

    public function storeUpdate(Request $request, Campaign $campaign): JsonResponse
    {
        if ($campaign->user_id !== $request->user()->id && !$request->user()->isAdmin()) {
            return response()->json(['message' => 'Akses ditolak.'], 403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:160'],
            'content' => ['required', 'string'],
            'image' => ['nullable', 'image', 'max:4096'],
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            $imagePath = '/storage/' . $request->file('image')->store('campaigns/updates', 'public');
        }

        $update = CampaignUpdate::create([
            'campaign_id' => $campaign->id,
            'title' => $validated['title'],
            'content' => $validated['content'],
            'image' => $imagePath,
        ]);

        return response()->json([
            'message' => 'Kabar terbaru berhasil dipublikasikan.',
            'update' => $update,
        ], 201);
    }
}
