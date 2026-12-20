<?php

namespace App\Services\Activity;

use App\Models\Campaign;
use App\Models\CampaignReaction;
use App\Models\CampaignUpdate;
use App\Models\Donation;
use App\Models\User;
use App\Services\Support\TextSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/** Aktivitas pengguna di semua kampanye, dibaca langsung dari tabel asalnya tanpa tabel sendiri. */
class ActivityService
{
    public const TYPE_DONATION = 'donation';
    public const TYPE_CAMPAIGN = 'campaign';
    public const TYPE_UPDATE = 'update';

    public const TYPES = [
        self::TYPE_DONATION,
        CampaignReaction::TYPE_LIKE,
        CampaignReaction::TYPE_DISLIKE,
        self::TYPE_CAMPAIGN,
        self::TYPE_UPDATE,
    ];

    private const PER_PAGE = 15;

    /** @param  string|null  $search  Judul, kategori, atau nomor kampanye */
    public function listFor(User $user, ?string $type, ?int $categoryId, ?string $search): LengthAwarePaginator
    {
        $sources = $this->sources($user);
        if ($categoryId !== null || $search !== null) {
            $campaigns = $this->matchingCampaigns($categoryId, $search);
            foreach ($sources as $source) {
                $source->whereIn($source->getModel() instanceof Campaign ? 'id' : 'campaign_id', $campaigns);
            }
        }

        $union = array_shift($sources)->toBase();
        foreach ($sources as $source) {
            $union->unionAll($source->toBase());
        }

        $page = DB::query()->fromSub($union, 'activities')
            ->when($type !== null, fn ($query) => $query->where('type', $type))
            ->orderByDesc('occurred_at')
            ->orderByDesc('id')
            ->orderBy('type')
            ->paginate(self::PER_PAGE);

        return $page->setCollection($this->present($page->getCollection(), $user));
    }

    /** @return Builder[] Kolomnya sama supaya bisa digabung: type, id, campaign_id, occurred_at */
    private function sources(User $user): array
    {
        return [
            Donation::where('user_id', $user->id)
                ->selectRaw("'" . self::TYPE_DONATION . "' as type, id, campaign_id, created_at as occurred_at"),
            // updated_at: suka yang diganti menjadi tidak suka tetap satu baris
            CampaignReaction::where('user_id', $user->id)
                ->selectRaw('type, id, campaign_id, updated_at as occurred_at'),
            Campaign::where('user_id', $user->id)
                ->selectRaw("'" . self::TYPE_CAMPAIGN . "' as type, id, id as campaign_id, created_at as occurred_at"),
            CampaignUpdate::whereIn('campaign_id', Campaign::where('user_id', $user->id)->select('id'))
                ->selectRaw("'" . self::TYPE_UPDATE . "' as type, id, campaign_id, created_at as occurred_at"),
        ];
    }

    /** Termasuk kampanye yang sudah dihapus, karena donasi dan reaksinya tetap tercatat. */
    private function matchingCampaigns(?int $categoryId, ?string $search): Builder
    {
        return Campaign::withTrashed()
            ->select('id')
            ->when($categoryId !== null, fn ($query) => $query->where('category_id', $categoryId))
            ->when($search !== null, fn ($query) => TextSearch::apply($query, $search, ['title', 'category.name']));
    }

    /** Lengkapi baris satu halaman dengan kampanye, donasi, dan judul kabarnya. */
    private function present(Collection $rows, User $user): Collection
    {
        $idsOf = fn (string $type) => $rows->where('type', $type)->pluck('id');
        $campaigns = Campaign::withTrashed()->with('category:id,name')->findMany($rows->pluck('campaign_id')->unique())->keyBy('id');
        $donations = Donation::findMany($idsOf(self::TYPE_DONATION))->keyBy('id');
        $updates = CampaignUpdate::findMany($idsOf(self::TYPE_UPDATE))->keyBy('id');

        return $rows->map(function ($row) use ($campaigns, $donations, $updates, $user) {
            $campaign = $campaigns[$row->campaign_id];

            return [
                'id' => (int) $row->id,
                'type' => $row->type,
                // Query gabungan memberi teks mentah; Carbon menyamakan formatnya dengan respons lain
                'occurred_at' => Carbon::parse($row->occurred_at),
                'campaign' => [
                    'id' => $campaign->id,
                    'title' => $campaign->title,
                    // Null bila halamannya tidak bisa dibuka pengguna ini
                    'slug' => !$campaign->trashed() && $campaign->isVisibleTo($user) ? $campaign->slug : null,
                    'category' => $campaign->category?->name,
                ],
                'donation' => $row->type === self::TYPE_DONATION ? $donations[$row->id]->only(['order_id', 'amount', 'status']) : null,
                'update_title' => $row->type === self::TYPE_UPDATE ? $updates[$row->id]->title : null,
            ];
        });
    }
}
