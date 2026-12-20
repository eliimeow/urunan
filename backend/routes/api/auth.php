<?php

use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Auth\GoogleAuthController;
use App\Http\Controllers\Api\Auth\SuspensionController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::middleware('throttle:login')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
    });
    Route::get('/google', [GoogleAuthController::class, 'redirect']);
    Route::get('/google/callback', [GoogleAuthController::class, 'callback']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/profile', [AuthController::class, 'updateProfile']);
        Route::put('/settings', [AuthController::class, 'updateSettings']);
        Route::put('/password', [AuthController::class, 'updatePassword'])->middleware('throttle:10,1,password');
        Route::post('/logout', [AuthController::class, 'logout']);

        // Satu-satunya route yang boleh dipakai akun yang disuspend
        Route::get('/suspension', [SuspensionController::class, 'show']);
        Route::post('/appeals', [SuspensionController::class, 'store']);
        Route::delete('/appeals/{appeal}', [SuspensionController::class, 'destroy']);
    });
});
