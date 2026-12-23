<?php

use Illuminate\Support\Facades\Route;

/*
 * Route dipisah per domain di folder routes/api.
 * Semua otomatis mendapat prefix /api dan middleware "api" dari RouteServiceProvider.
 */
Route::get('/health', fn () => response()->json(['status' => 'ok', 'app' => 'Urunan API']));

require __DIR__ . '/api/auth.php';
require __DIR__ . '/api/files.php';
require __DIR__ . '/api/campaigns.php';
require __DIR__ . '/api/donations.php';
require __DIR__ . '/api/activity.php';
require __DIR__ . '/api/notifications.php';
require __DIR__ . '/api/students.php';
require __DIR__ . '/api/admin.php';
require __DIR__ . '/api/web-config.php';
