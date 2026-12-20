<?php

use App\Http\Controllers\Api\Donation\DonationController;
use App\Http\Controllers\Api\Donation\LeaderboardController;
use App\Http\Controllers\Api\Donation\MidtransWebhookController;
use App\Http\Controllers\Api\Donation\ThankYouCardController;
use App\Http\Controllers\Api\Donation\TierController;
use Illuminate\Support\Facades\Route;

Route::get('/leaderboard', [LeaderboardController::class, 'index']);
Route::get('/tiers', [TierController::class, 'index']);

// Dipanggil oleh Midtrans; keasliannya diperiksa lewat signature SHA-512. Dibatasi karena setiap panggilan dicatat
Route::post('/midtrans/webhook', MidtransWebhookController::class)->middleware('throttle:120,1,midtrans');

// Donasi wajib login
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/campaigns/{campaign}/donate', [DonationController::class, 'store']);
    Route::get('/my/donations', [DonationController::class, 'index']);
    Route::get('/my/donations/pending', [DonationController::class, 'pending']);
    Route::get('/my/tier', [TierController::class, 'mine']);
    Route::get('/my/donations/impact', [DonationController::class, 'impact']);
    Route::get('/my/donations/export', [DonationController::class, 'export']);
    Route::get('/donations/{orderId}', [DonationController::class, 'show']);
    Route::get('/my/thank-you-cards', [ThankYouCardController::class, 'index']);
    Route::get('/donations/{orderId}/thank-you-card', [ThankYouCardController::class, 'show']);
    Route::post('/donations/{orderId}/cancel', [DonationController::class, 'cancel']);
});
