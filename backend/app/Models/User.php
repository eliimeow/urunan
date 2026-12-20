<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    public const ROLE_DONOR = 'donor';
    public const ROLE_STUDENT = 'student';
    public const ROLE_ADMIN = 'admin';
    public const ROLES = [self::ROLE_DONOR, self::ROLE_STUDENT, self::ROLE_ADMIN];

    protected $fillable = [
        'name',
        'email',
        'email_verified_at',
        'password',
        'has_password',
        'phone',
        'role',
        'is_active',
        'google_id',
        'avatar',
        'hide_name',
        'hide_from_leaderboard',
        'hide_tier',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'google_id',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'has_password' => 'boolean',
        'is_active' => 'boolean',
        'hide_name' => 'boolean',
        'hide_from_leaderboard' => 'boolean',
        'hide_tier' => 'boolean',
    ];

    public function studentProfile(): HasOne
    {
        return $this->hasOne(StudentProfile::class);
    }

    public function suspensions(): HasMany
    {
        return $this->hasMany(UserSuspension::class);
    }

    /** Suspend yang masih berlaku (belum dicabut), bila ada. */
    public function activeSuspension(): HasOne
    {
        return $this->hasOne(UserSuspension::class)->whereNull('lifted_at')->latest('id');
    }

    public function campaigns(): HasMany
    {
        return $this->hasMany(Campaign::class);
    }

    public function donations(): HasMany
    {
        return $this->hasMany(Donation::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isStudent(): bool
    {
        return $this->role === self::ROLE_STUDENT;
    }

    public function hasVerifiedStudentProfile(): bool
    {
        return (bool) $this->studentProfile?->isApproved();
    }
}
