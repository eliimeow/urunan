<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CampaignController;
use App\Http\Controllers\Api\DonationController;
use App\Http\Controllers\Api\StudentProfileController;
use Illuminate\Support\Facades\Route;

// Cek status API
Route::get('/health', fn () => response()->json(['status' => 'ok', 'app' => 'Urunan API']));

// Autentikasi & Login Google
Route::post('/auth/register', [AuthController::class, 'register']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::get('/auth/google', [AuthController::class, 'googleRedirect']);
Route::get('/auth/google/callback', [AuthController::class, 'googleCallback']);

// Kampanye publik & leaderboard
Route::get('/categories', [CampaignController::class, 'categories']);
Route::get('/campaigns', [CampaignController::class, 'index']);
Route::get('/campaigns/{slug}', [CampaignController::class, 'show']);
Route::post('/campaigns/{campaign}/report', [CampaignController::class, 'report']);
Route::get('/leaderboard', [CampaignController::class, 'leaderboard']);

// Webhook Midtrans (verifikasi signature SHA-512)
Route::post('/midtrans/webhook', [DonationController::class, 'webhook']);

// Route terautentikasi
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // Donasi (wajib login sesuai schema.sql)
    Route::post('/campaigns/{campaign}/donate', [DonationController::class, 'store']);
    Route::get('/my/donations', [DonationController::class, 'myDonations']);
    Route::get('/donations/{orderId}', [DonationController::class, 'show']);

    // Pengajuan verifikasi mahasiswa
    Route::get('/student/profile', [StudentProfileController::class, 'show']);
    Route::post('/student/profile', [StudentProfileController::class, 'submit']);

    // Mahasiswa (campaigner) & admin
    Route::middleware('role:student,admin')->group(function () {
        Route::get('/my/campaigns', [CampaignController::class, 'myCampaigns']);
        Route::post('/campaigns', [CampaignController::class, 'store']);
        Route::put('/campaigns/{campaign}', [CampaignController::class, 'update']);
        Route::post('/campaigns/{campaign}/submit-review', [CampaignController::class, 'submitForReview']);
        Route::post('/campaigns/{campaign}/documents', [CampaignController::class, 'uploadDocument']);
        Route::post('/campaigns/{campaign}/updates', [CampaignController::class, 'storeUpdate']);
        Route::post('/campaigns/{campaign}/disbursements', [StudentProfileController::class, 'requestDisbursement']);
    });

    // Unduh dokumen privat (khusus pemilik kampanye atau admin)
    Route::get('/campaign-documents/{document}/download', [CampaignController::class, 'downloadDocument']);

    // Panel admin
    Route::prefix('admin')->middleware('role:admin')->group(function () {
        Route::get('/stats', [AdminController::class, 'stats']);
        Route::get('/students', [AdminController::class, 'studentProfiles']);
        Route::get('/students/{studentProfile}/documents/{type}', [AdminController::class, 'studentDocument']);
        Route::post('/students/{studentProfile}/review', [AdminController::class, 'reviewStudent']);

        Route::get('/campaigns', [AdminController::class, 'campaigns']);
        Route::post('/campaigns/{campaign}/review', [AdminController::class, 'reviewCampaign']);

        Route::get('/disbursements', [AdminController::class, 'disbursements']);
        Route::post('/disbursements/{disbursement}/process', [AdminController::class, 'processDisbursement']);

        Route::get('/reports', [AdminController::class, 'reports']);
        Route::post('/reports/{report}/handle', [AdminController::class, 'handleReport']);

        Route::get('/audit-logs', [AdminController::class, 'auditLogs']);
    });
});
