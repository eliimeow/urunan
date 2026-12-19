<?php

namespace App\Services\WebConfig;

use App\Models\Donation;
use App\Models\User;
use App\Services\Support\AuditLogger;
use App\Services\Support\CsvExporter;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Moderasi pesan donatur yang tampil di beranda dan halaman kampanye. */
class DonationMessageService
{
    private const PER_PAGE = 20;

    public function __construct(private AuditLogger $audit, private CsvExporter $csv)
    {
    }

    /** @param  bool|null  $hidden  Null berarti semua */
    public function list(?bool $hidden, ?string $search): LengthAwarePaginator
    {
        return $this->query($hidden, $search)->orderByDesc('paid_at')->orderByDesc('id')->paginate(self::PER_PAGE);
    }

    public function export(?bool $hidden, ?string $search): StreamedResponse
    {
        return $this->csv->download('pesan-donasi', $this->query($hidden, $search), [
            'ID' => fn (Donation $row) => $row->id,
            'Donatur' => fn (Donation $row) => $row->user?->name,
            'Email' => fn (Donation $row) => $row->user?->email,
            'Anonim' => fn (Donation $row) => $row->isNameHidden() ? 'Ya' : 'Tidak',
            'Kampanye' => fn (Donation $row) => $row->campaign?->title,
            'Pesan' => fn (Donation $row) => $row->message,
            'Dibayar' => fn (Donation $row) => $row->paid_at,
            'Disembunyikan' => fn (Donation $row) => $row->message_hidden_at,
        ]);
    }

    public function setHidden(User $admin, Donation $donation, bool $hidden): void
    {
        DB::transaction(function () use ($admin, $donation, $hidden) {
            $donation->update(['message_hidden_at' => $hidden ? now() : null]);
            $this->audit->record($admin, $hidden ? 'donation_message.hidden' : 'donation_message.shown', $donation, ['message' => $donation->message]);
        });
    }

    private function query(?bool $hidden, ?string $search): Builder
    {
        return Donation::select('id', 'campaign_id', 'user_id', 'is_anonymous', 'message', 'message_hidden_at', 'amount', 'paid_at')
            ->with(['user:id,name,email,hide_name', 'campaign:id,title,slug'])
            ->where('status', Donation::STATUS_PAID)
            ->whereNotNull('message')
            ->when($hidden !== null, fn ($query) => $query->whereNull('message_hidden_at', not: $hidden))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, ['message', 'user.name', 'user.email', 'campaign.title']));
    }
}
