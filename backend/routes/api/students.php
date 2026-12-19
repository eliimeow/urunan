<?php

use App\Http\Controllers\Api\Student\DisbursementController;
use App\Http\Controllers\Api\Student\StudentProfileController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    // Pengajuan verifikasi mahasiswa terbuka untuk semua pengguna yang login
    Route::get('/student/profile', [StudentProfileController::class, 'show']);
    Route::post('/student/profile', [StudentProfileController::class, 'submit']);

    Route::middleware('role:student,admin')->group(function () {
        Route::get('/my/disbursements', [DisbursementController::class, 'index']);
        Route::get('/my/disbursements/export', [DisbursementController::class, 'export']);
        Route::get('/my/disbursements/summary', [DisbursementController::class, 'summary']);
        Route::post('/campaigns/{campaign}/disbursements', [DisbursementController::class, 'store']);
    });
});
