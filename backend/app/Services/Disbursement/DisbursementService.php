<?php

namespace App\Services\Disbursement;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\Disbursement;
use App\Models\StudentProfile;
use App\Models\User;
use App\Services\Support\AuditLogger;
use App\Services\Support\FileStorage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

class DisbursementService
{
    public const MIN_AMOUNT = 10000;
    private const PER_PAGE = 20;

    public function __construct(private FileStorage $files, private AuditLogger $audit)
    {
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

    /** @param  string[]|null  $statuses */
    public function list(?array $statuses): LengthAwarePaginator
    {
        return Disbursement::with([
            'campaign:id,title,slug,user_id,collected_amount',
            'campaign.user:id,name,email',
        ])
            ->when($statuses !== null, fn ($query) => $query->whereIn('status', $statuses))
            ->orderByPriority('status', [
                Disbursement::STATUS_PENDING,
                Disbursement::STATUS_PROCESSED,
                Disbursement::STATUS_FAILED,
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(self::PER_PAGE);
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

            $proofPath = $proof
                ? $this->files->storePublic($proof, 'disbursements/proofs')
                : $locked->proof_path;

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

            return $locked->fresh();
        });
    }
}
