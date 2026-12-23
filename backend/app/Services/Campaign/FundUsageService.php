<?php

namespace App\Services\Campaign;

use App\Exceptions\ApiException;
use App\Models\Campaign;
use App\Models\CampaignExpense;
use App\Models\Disbursement;
use App\Services\Support\FileStorage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

/** Transparansi dana: yang terkumpul, yang sudah cair, dan dipakai untuk apa. */
class FundUsageService
{
    public function __construct(private FileStorage $files)
    {
    }

    /**
     * Dibaca publik, jadi rekening, catatan, dan bukti transfer pencairannya tidak ikut.
     *
     * @return array<string, mixed>
     */
    public function summary(Campaign $campaign): array
    {
        $disbursements = $campaign->disbursements()
            ->where('status', Disbursement::STATUS_PROCESSED)
            ->orderByDesc('processed_at')
            ->orderByDesc('id')
            ->get(['id', 'amount', 'processed_at']);
        $expenses = $campaign->expenses()->get();

        return [
            'collected' => $campaign->collected_amount,
            'disbursed' => (int) $disbursements->sum('amount'),
            'used' => (int) $expenses->sum('amount'),
            'disbursements' => $disbursements,
            'expenses' => $expenses,
        ];
    }

    /** @param  array{title: string, amount: int, spent_on: string}  $data */
    public function addExpense(Campaign $campaign, array $data, ?UploadedFile $receipt): CampaignExpense
    {
        return DB::transaction(function () use ($campaign, $data, $receipt) {
            // Dikunci agar dua catatan yang dikirim bersamaan tidak melebihi dana yang cair
            $locked = Campaign::lockForUpdate()->findOrFail($campaign->id);
            $funds = $this->summary($locked);
            $remaining = max(0, $funds['disbursed'] - $funds['used']);
            if ($data['amount'] > $remaining) {
                throw new ApiException('Dana cair yang belum dicatat pemakaiannya tinggal Rp ' . number_format($remaining, 0, ',', '.') . '.');
            }

            return $locked->expenses()->create([
                'title' => $data['title'],
                'amount' => $data['amount'],
                'spent_on' => $data['spent_on'],
                'receipt' => $receipt ? $this->files->storePublic($receipt, 'campaigns/receipts') : null,
            ]);
        });
    }

    public function deleteExpense(CampaignExpense $expense): void
    {
        $expense->delete();
        $this->files->deletePublic($expense->receipt);
    }
}
