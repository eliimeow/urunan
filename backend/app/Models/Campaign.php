<?php

namespace App\Models;

use App\Models\Concerns\OrdersByPriority;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Campaign extends Model
{
    use OrdersByPriority, SoftDeletes;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_PENDING_REVIEW = 'pending_review';
    public const STATUS_ACTIVE = 'active';
    public const STATUS_COMPLETED = 'completed';
    /** Data lama dari aksi "Tutup", yang sudah diganti menjadi completed. */
    public const STATUS_CLOSED = 'closed';
    public const STATUS_REJECTED = 'rejected';
    /** Ditangguhkan sementara oleh admin; pemilik dapat mengajukan banding. */
    public const STATUS_SUSPENDED = 'suspended';

    /** Status yang tampil di halaman publik. */
    public const PUBLIC_STATUSES = [self::STATUS_ACTIVE, self::STATUS_COMPLETED];

    /** Belum lolos peninjauan atau sedang disuspend: hanya terlihat oleh pemilik dan admin. */
    public const HIDDEN_STATUSES = [
        self::STATUS_DRAFT,
        self::STATUS_PENDING_REVIEW,
        self::STATUS_REJECTED,
        self::STATUS_SUSPENDED,
    ];

    /** Status yang memakai jatah kampanye aktif (lihat CampaignQuota). */
    public const QUOTA_STATUSES = [self::STATUS_ACTIVE, self::STATUS_SUSPENDED];

    /** Status yang boleh diubah pemiliknya dan diajukan (ulang) untuk ditinjau admin. */
    public const SUBMITTABLE_STATUSES = [self::STATUS_DRAFT, self::STATUS_REJECTED];

    protected $fillable = [
        'user_id',
        'category_id',
        'title',
        'slug',
        'short_description',
        'story',
        'cover_image',
        'target_amount',
        'collected_amount',
        'donors_count',
        'deadline_at',
        'status',
        'rejection_reason',
        'reviewed_by',
        'reviewed_at',
        'published_at',
        'is_featured',
    ];

    protected $casts = [
        'user_id' => 'integer',
        'category_id' => 'integer',
        'reviewed_by' => 'integer',
        'target_amount' => 'integer',
        'collected_amount' => 'integer',
        'donors_count' => 'integer',
        'views_count' => 'integer',
        'deadline_at' => 'datetime',
        'reviewed_at' => 'datetime',
        'published_at' => 'datetime',
        'is_featured' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(CampaignDocument::class);
    }

    public function updates(): HasMany
    {
        return $this->hasMany(CampaignUpdate::class)->orderByDesc('created_at');
    }

    public function images(): HasMany
    {
        return $this->hasMany(CampaignImage::class)->orderBy('id');
    }

    public function reactions(): HasMany
    {
        return $this->hasMany(CampaignReaction::class);
    }

    public function donations(): HasMany
    {
        return $this->hasMany(Donation::class);
    }

    public function disbursements(): HasMany
    {
        return $this->hasMany(Disbursement::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(CampaignExpense::class)->orderByDesc('spent_on')->orderByDesc('id');
    }

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    /** Suspend yang masih berlaku (belum dicabut), bila ada. */
    public function activeSuspension(): HasOne
    {
        return $this->hasOne(CampaignSuspension::class)->whereNull('lifted_at');
    }

    /** Masih menerima donasi: aktif dan belum melewati tenggat. */
    public function scopeOpen(Builder $query): void
    {
        $query->where('status', self::STATUS_ACTIVE)->where('deadline_at', '>', now());
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->user_id === $user->id;
    }

    public function isVisibleTo(?User $user): bool
    {
        return !in_array($this->status, self::HIDDEN_STATUSES, true)
            || ($user !== null && ($this->isOwnedBy($user) || $user->isAdmin()));
    }

    /** Dana terkumpul dikurangi pencairan yang sedang menunggu atau sudah diproses. */
    public function availableBalance(): int
    {
        $reserved = $this->disbursements()
            ->whereIn('status', Disbursement::RESERVING_STATUSES)
            ->sum('amount');

        return max(0, $this->collected_amount - (int) $reserved);
    }
}
