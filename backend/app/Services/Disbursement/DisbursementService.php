<?php

namespace App\Services\Disbursement;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\Disbursement;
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
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DisbursementService
{
    public const MIN_AMOUNT = 10000;
    private const PER_PAGE = 20;

    public function __construct(
        private FileStorage $files,
        private AuditLogger $audit,
        private CsvExporter $csv,
        private NotificationService $notifications,
    ) {
    }

    public function ensureBankAccountIsComplete(StudentProfile $profile): void
    {
        if (!$profile->hasCompleteBankAccount()) {
            throw new ApiException('Data rekening bank pada profil mahasiswa belum lengkap.');
        }
    }

    /** Ajukan pencairan ke rekening yang tersimpan di profil mahasiswa. */
    public function request(Campaign $campaign, StudentProfile $profile, int $amount, ?string $note): Disbursement
    {
        return DB::transaction(function () use ($campaign, $profile, $amount, $note) {
            $locked = $this->reserveBalance($campaign->id, $amount);
            if ($locked->status === Campaign::STATUS_SUSPENDED) {
                throw new ApiException('Dana tidak dapat dicairkan selama kampanye disuspend.', 403);
            }

            return Disbursement::create([
                'campaign_id' => $campaign->id,
                'amount' => $amount,
                'platform_fee' => 0,
                'bank_name' => $profile->bank_name,
                'account_number' => $profile->account_number,
                'account_holder' => $profile->account_holder,
                'status' => Disbursement::STATUS_PENDING,
                'note' => $note,
            ]);
        });
    }

    /**
     * Kunci baris kampanye lalu pastikan saldonya cukup. Permintaan lain untuk kampanye yang
     * sama menunggu sampai transaksi ini selesai, jadi wajib dipanggil di dalam transaksi.
     */
    private function reserveBalance(int $campaignId, int $amount): Campaign
    {
        $campaign = Campaign::withTrashed()->lockForUpdate()->findOrFail($campaignId);
        $available = $campaign->availableBalance();

        if ($amount > $available) {
            throw new ApiException('Saldo tersedia untuk dicairkan hanya Rp ' . number_format($available, 0, ',', '.'));
        }

        return $campaign;
    }

    /**
     * Riwayat penarikan dari semua kampanye milik pengguna, terbaru dulu. Nomor rekening tidak ikut.
     *
     * @param  string[]|null  $statuses
     */
    public function historyOf(User $user, ?array $statuses, ?string $search = null): LengthAwarePaginator
    {
        return $this->ownHistory($user, $statuses, $search)
            ->select('id', 'campaign_id', 'amount', 'platform_fee', 'bank_name', 'account_holder', 'status', 'proof_path', 'note', 'processed_at', 'created_at')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /**
     * Isi CSV sama dengan riwayatnya: tanpa data pemilik (diri sendiri) dan nomor rekening.
     *
     * @param  string[]|null  $statuses
     */
    public function exportOf(User $user, ?array $statuses, ?string $search = null): StreamedResponse
    {
        return $this->csv->download(
            'riwayat-penarikan',
            $this->ownHistory($user, $statuses, $search),
            Arr::except($this->exportColumns(), ['Pemilik', 'Email Pemilik', 'Nomor Rekening'])
        );
    }

    /** @param  string[]|null  $statuses */
    private function ownHistory(User $user, ?array $statuses, ?string $search): Builder
    {
        return $this->filtered($this->ownedBy($user)->with('campaign:id,title,slug'), $statuses, $search, [
            'account_holder',
            'bank_name',
            'campaign.title',
        ]);
    }

    /**
     * Jumlah dan total nominal penarikan pengguna per status.
     *
     * @return array<string, array{count: int, amount: int}>
     */
    public function summaryOf(User $user): array
    {
        $rows = $this->ownedBy($user)
            ->groupBy('status')
            ->selectRaw('status, COUNT(*) as total_count, SUM(amount) as total_amount')
            ->toBase()
            ->get()
            ->keyBy('status');

        return collect([Disbursement::STATUS_PENDING, Disbursement::STATUS_PROCESSED, Disbursement::STATUS_FAILED])
            ->mapWithKeys(fn (string $status) => [$status => [
                'count' => (int) ($rows[$status]->total_count ?? 0),
                'amount' => (int) ($rows[$status]->total_amount ?? 0),
            ]])
            ->all();
    }

    private function ownedBy(User $user): Builder
    {
        return Disbursement::whereHas('campaign', fn ($query) => $query->where('user_id', $user->id));
    }

    /** @param  string[]|null  $statuses */
    public function list(?array $statuses, ?string $bank = null, ?string $search = null): LengthAwarePaginator
    {
        return $this->query($statuses, $bank, $search)
            ->orderByPriority('status', [
                Disbursement::STATUS_PENDING,
                Disbursement::STATUS_PROCESSED,
                Disbursement::STATUS_FAILED,
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
    }

    /** @param  string[]|null  $statuses */
    public function export(?array $statuses, ?string $bank = null, ?string $search = null): StreamedResponse
    {
        return $this->csv->download('pencairan-dana', $this->query($statuses, $bank, $search), $this->exportColumns());
    }

    /** @return array<string, callable> */
    private function exportColumns(): array
    {
        return [
            'ID' => fn (Disbursement $row) => $row->id,
            'Kampanye' => fn (Disbursement $row) => $row->campaign?->title,
            'Pemilik' => fn (Disbursement $row) => $row->campaign?->user?->name,
            'Email Pemilik' => fn (Disbursement $row) => $row->campaign?->user?->email,
            'Jumlah' => fn (Disbursement $row) => $row->amount,
            'Biaya Platform' => fn (Disbursement $row) => $row->platform_fee,
            'Bank' => fn (Disbursement $row) => $row->bank_name,
            'Nomor Rekening' => fn (Disbursement $row) => $row->maskedAccountNumber(),
            'Atas Nama' => fn (Disbursement $row) => $row->account_holder,
            'Status' => fn (Disbursement $row) => $row->status,
            'Catatan' => fn (Disbursement $row) => $row->note,
            'Diajukan' => fn (Disbursement $row) => $row->created_at,
            'Diproses' => fn (Disbursement $row) => $row->processed_at,
        ];
    }

    /** Pilihan filter, diambil dari pencairan yang benar-benar ada. */
    public function banks(): Collection
    {
        return Disbursement::distinct()->orderBy('bank_name')->pluck('bank_name');
    }

    /** @param  string[]|null  $statuses */
    private function query(?array $statuses, ?string $bank, ?string $search): Builder
    {
        $query = Disbursement::with([
            'campaign:id,title,slug,user_id,collected_amount',
            'campaign.user:id,name,email',
        ])->when($bank !== null, fn ($query) => $query->where('bank_name', $bank));

        return $this->filtered($query, $statuses, $search, [
            'account_holder',
            'bank_name',
            'campaign.title',
            'campaign.user.name',
            'campaign.user.email',
        ]);
    }

    /**
     * @param  string[]|null  $statuses
     * @param  string[]  $searchable  Kolom yang dicari
     */
    private function filtered(Builder $query, ?array $statuses, ?string $search, array $searchable): Builder
    {
        return $query
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, $searchable));
    }

    public function process(Disbursement $disbursement, User $admin, string $status, ?string $note, ?UploadedFile $proof): Disbursement
    {
        return DB::transaction(function () use ($disbursement, $admin, $status, $note, $proof) {
            // Urutan kunci selalu kampanye lalu pencairan agar tidak deadlock
            Campaign::withTrashed()->lockForUpdate()->findOrFail($disbursement->campaign_id);
            $locked = Disbursement::lockForUpdate()->findOrFail($disbursement->id);
            $oldStatus = $locked->status;

            // Pencairan gagal sudah melepas saldonya, jadi saldo harus dicek lagi sebelum dicairkan
            if ($oldStatus === Disbursement::STATUS_FAILED && $status === Disbursement::STATUS_PROCESSED) {
                $this->reserveBalance($locked->campaign_id, $locked->amount);
            }

            // Bukti transfer lama tidak berlaku lagi bila transfernya gagal; jejaknya tetap ada di audit log
            $proofPath = $status === Disbursement::STATUS_PROCESSED && $proof
                ? $this->files->storePublic($proof, 'disbursements/proofs')
                : null;

            $locked->update([
                'status' => $status,
                'note' => $note ?? $locked->note,
                'proof_path' => $proofPath,
                'processed_by' => $admin->id,
                'processed_at' => now(),
            ]);

            $this->audit->record(
                $admin,
                "disbursement.{$status}",
                $locked,
                ['status' => $oldStatus],
                ['status' => $status, 'proof_path' => $proofPath]
            );
            if ($oldStatus !== $status) {
                $this->notifications->disbursementProcessed($locked);
            }

            return $locked->fresh();
        });
    }
}
