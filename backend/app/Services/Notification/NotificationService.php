<?php

namespace App\Services\Notification;

use App\Models\Campaign;
use App\Models\CampaignSave;
use App\Models\CampaignUpdate;
use App\Models\Disbursement;
use App\Models\Donation;
use App\Models\StudentProfile;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;

/**
 * Notifikasi di dalam aplikasi. Method pengirimnya dipanggil di dalam transaksi kejadiannya, jadi notifikasi
 * tidak pernah tercatat untuk sesuatu yang batal terjadi.
 */
class NotificationService
{
    private const PER_PAGE = 10;
    private const INSERT_CHUNK = 500;

    public function listFor(User $user): LengthAwarePaginator
    {
        return UserNotification::where('user_id', $user->id)->orderByDesc('id')->paginate(self::PER_PAGE);
    }

    public function unreadCount(User $user): int
    {
        return UserNotification::where('user_id', $user->id)->whereNull('read_at')->count();
    }

    /** Tanpa `$id`, semuanya ditandai. Notifikasi milik orang lain tidak tersentuh. */
    public function markRead(User $user, ?int $id): void
    {
        UserNotification::where('user_id', $user->id)
            ->whereNull('read_at')
            ->when($id !== null, fn ($query) => $query->whereKey($id))
            ->update(['read_at' => now()]);
    }

    public function donationReceived(Donation $donation): void
    {
        $campaign = Campaign::withTrashed()->findOrFail($donation->campaign_id);
        if ($campaign->user_id === $donation->user_id) {
            return;
        }

        $donor = $donation->isNameHidden() ? Donation::HIDDEN_NAME : $donation->user?->name;
        $this->send(
            [$campaign->user_id],
            UserNotification::TYPE_DONATION,
            'Donasi masuk ' . $this->rupiah($donation->amount),
            "{$donor} berdonasi untuk \"{$campaign->title}\".",
            $this->manageLink($campaign->id)
        );
    }

    public function campaignReviewed(Campaign $campaign): void
    {
        $approved = $campaign->status === Campaign::STATUS_ACTIVE;
        $this->send(
            [$campaign->user_id],
            $approved ? UserNotification::TYPE_CAMPAIGN_APPROVED : UserNotification::TYPE_CAMPAIGN_REJECTED,
            $approved ? 'Kampanye disetujui' : 'Kampanye ditolak',
            $approved
                ? "\"{$campaign->title}\" sudah tampil dan bisa menerima donasi."
                : "\"{$campaign->title}\" perlu diperbaiki: {$campaign->rejection_reason}",
            $this->manageLink($campaign->id)
        );
    }

    public function verificationReviewed(StudentProfile $profile): void
    {
        $approved = $profile->isApproved();
        $this->send(
            [$profile->user_id],
            $approved ? UserNotification::TYPE_VERIFICATION_APPROVED : UserNotification::TYPE_VERIFICATION_REJECTED,
            $approved ? 'Verifikasi mahasiswa disetujui' : 'Verifikasi mahasiswa ditolak',
            $approved ? 'Anda sekarang bisa membuat kampanye.' : "Perbaiki lalu ajukan lagi: {$profile->rejection_reason}",
            $approved ? '/dashboard?tab=campaigns' : '/dashboard?tab=kyc'
        );
    }

    public function disbursementProcessed(Disbursement $disbursement): void
    {
        $campaign = Campaign::withTrashed()->findOrFail($disbursement->campaign_id);
        $processed = $disbursement->status === Disbursement::STATUS_PROCESSED;
        $amount = $this->rupiah($disbursement->amount);
        $this->send(
            [$campaign->user_id],
            $processed ? UserNotification::TYPE_DISBURSEMENT_PROCESSED : UserNotification::TYPE_DISBURSEMENT_FAILED,
            $processed ? "Dana {$amount} sudah cair" : "Pencairan {$amount} gagal",
            $processed
                ? "Catat pemakaiannya supaya donatur \"{$campaign->title}\" tahu dananya dipakai untuk apa."
                : "Saldonya kembali ke \"{$campaign->title}\"." . ($disbursement->note ? " Catatan: {$disbursement->note}" : ''),
            $this->manageLink($campaign->id)
        );
    }

    /** Untuk donatur dan yang menyimpan kampanyenya. Kabar di kampanye yang belum tampil tidak dikirim. */
    public function campaignUpdated(Campaign $campaign, CampaignUpdate $update): void
    {
        if (!in_array($campaign->status, Campaign::PUBLIC_STATUSES, true)) {
            return;
        }

        $followers = Donation::where('campaign_id', $campaign->id)
            ->where('status', Donation::STATUS_PAID)
            ->select('user_id')
            ->union(CampaignSave::where('campaign_id', $campaign->id)->select('user_id'))
            ->pluck('user_id')
            ->reject(fn ($id) => (int) $id === $campaign->user_id);

        $this->send(
            $followers->all(),
            UserNotification::TYPE_CAMPAIGN_UPDATE,
            "Kabar baru: {$update->title}",
            "Dari kampanye \"{$campaign->title}\".",
            "/campaigns/{$campaign->slug}?tab=updates"
        );
    }

    /** @param  int[]  $userIds */
    private function send(array $userIds, string $type, string $title, string $body, string $link): void
    {
        // Judul dan alasan ditulis pengguna, jadi bisa melebihi kolomnya
        $row = [
            'type' => $type,
            'title' => Str::limit($title, 150),
            'body' => Str::limit($body, 290),
            'link' => $link,
            'created_at' => now(),
        ];

        foreach (array_chunk($userIds, self::INSERT_CHUNK) as $chunk) {
            UserNotification::insert(array_map(fn ($id) => $row + ['user_id' => $id], $chunk));
        }
    }

    private function manageLink(int $campaignId): string
    {
        return "/dashboard/campaigns/{$campaignId}";
    }

    private function rupiah(int $amount): string
    {
        return 'Rp ' . number_format($amount, 0, ',', '.');
    }
}
