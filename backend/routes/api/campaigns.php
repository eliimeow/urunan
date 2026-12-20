<?php

use App\Http\Controllers\Api\Campaign\CampaignAppealController;
use App\Http\Controllers\Api\Campaign\CampaignController;
use App\Http\Controllers\Api\Campaign\CampaignDocumentController;
use App\Http\Controllers\Api\Campaign\CampaignEngagementController;
use App\Http\Controllers\Api\Campaign\CampaignImageController;
use App\Http\Controllers\Api\Campaign\CampaignUpdateController;
use App\Http\Controllers\Api\Campaign\CategoryController;
use App\Http\Controllers\Api\Campaign\FundraiserController;
use App\Http\Controllers\Api\Campaign\HomeController;
use App\Http\Controllers\Api\Campaign\MyCampaignController;
use App\Http\Controllers\Api\Campaign\ReportController;
use Illuminate\Support\Facades\Route;

// Publik
Route::get('/home', HomeController::class);
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/campaigns', [CampaignController::class, 'index']);
Route::get('/campaigns/{slug}', [CampaignController::class, 'show']);
Route::get('/campaigns/{campaign}/donations', [CampaignController::class, 'donations']);
Route::get('/fundraisers/{user}', [FundraiserController::class, 'show']);
// Bisa ditulis tanpa login, jadi batasnya lebih ketat daripada membaca
Route::post('/campaigns/{campaign}/view', [CampaignEngagementController::class, 'view'])->middleware('throttle:60,1,view');
Route::post('/campaigns/{campaign}/report', [ReportController::class, 'store'])->middleware('throttle:10,1,report');

// Suka / tidak suka wajib login; "role" tanpa parameter menolak akun nonaktif
Route::middleware(['auth:sanctum', 'role'])
    ->post('/campaigns/{campaign}/reaction', [CampaignEngagementController::class, 'react']);

// Mahasiswa (penggalang dana) & admin
Route::middleware(['auth:sanctum', 'role:student,admin'])->group(function () {
    Route::get('/my/campaigns', [MyCampaignController::class, 'index']);
    Route::get('/my/campaigns/history', [MyCampaignController::class, 'history']);
    Route::get('/my/campaigns/history/export', [MyCampaignController::class, 'exportHistory']);
    Route::get('/my/campaigns/{campaign}', [MyCampaignController::class, 'show']);
    Route::get('/my/campaigns/{campaign}/stats', [MyCampaignController::class, 'stats']);
    Route::post('/campaigns', [MyCampaignController::class, 'store']);
    Route::put('/campaigns/{campaign}', [MyCampaignController::class, 'update']);
    Route::post('/campaigns/{campaign}/submit-review', [MyCampaignController::class, 'submitForReview']);
    Route::post('/campaigns/{campaign}/documents', [CampaignDocumentController::class, 'store']);
    Route::delete('/campaigns/{campaign}/documents/{document}', [CampaignDocumentController::class, 'destroy']);
    Route::post('/campaigns/{campaign}/images', [CampaignImageController::class, 'store']);
    Route::delete('/campaigns/{campaign}/images/{image}', [CampaignImageController::class, 'destroy']);
    Route::post('/campaigns/{campaign}/updates', [CampaignUpdateController::class, 'store']);
    Route::put('/campaigns/{campaign}/updates/{update}', [CampaignUpdateController::class, 'update']);
    Route::delete('/campaigns/{campaign}/updates/{update}', [CampaignUpdateController::class, 'destroy']);
    Route::post('/campaigns/{campaign}/appeal', [CampaignAppealController::class, 'store']);
    Route::delete('/campaigns/{campaign}/appeal', [CampaignAppealController::class, 'destroy']);
});

// Dokumen privat: hak akses pemilik atau admin diperiksa oleh CampaignPolicy
Route::middleware('auth:sanctum')
    ->get('/campaign-documents/{document}/download', [CampaignDocumentController::class, 'download']);
