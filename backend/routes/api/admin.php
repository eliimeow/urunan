<?php

use App\Http\Controllers\Api\Admin\AppealController;
use App\Http\Controllers\Api\Admin\AuditLogController;
use App\Http\Controllers\Api\Admin\CampaignModerationController;
use App\Http\Controllers\Api\Admin\CampaignSuspensionController;
use App\Http\Controllers\Api\Admin\DashboardController;
use App\Http\Controllers\Api\Admin\DisbursementController;
use App\Http\Controllers\Api\Admin\ReportController;
use App\Http\Controllers\Api\Admin\StudentVerificationController;
use App\Http\Controllers\Api\Admin\UserController;
use App\Http\Controllers\Api\Admin\UserSuspensionController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')->middleware(['auth:sanctum', 'role:admin'])->group(function () {
    Route::get('/stats', [DashboardController::class, 'stats']);

    Route::get('/audit-logs', [AuditLogController::class, 'index']);
    Route::get('/audit-logs/filters', [AuditLogController::class, 'filters']);
    Route::get('/audit-logs/export', [AuditLogController::class, 'export']);

    Route::get('/users', [UserController::class, 'index']);
    Route::get('/users/export', [UserController::class, 'export']);
    Route::post('/users', [UserController::class, 'store']);
    Route::put('/users/{user}', [UserController::class, 'update']);
    Route::delete('/users/{user}', [UserController::class, 'destroy']);
    Route::post('/users/{user}/suspend', [UserSuspensionController::class, 'suspend']);
    Route::post('/users/{user}/unsuspend', [UserSuspensionController::class, 'unsuspend']);

    Route::get('/appeals', [AppealController::class, 'index']);
    Route::get('/appeals/export', [AppealController::class, 'export']);
    Route::get('/appeals/{appeal}/attachments/{file}', [AppealController::class, 'attachment']);
    Route::post('/appeals/{appeal}/review', [AppealController::class, 'review']);

    Route::get('/students', [StudentVerificationController::class, 'index']);
    Route::get('/students/filters', [StudentVerificationController::class, 'filters']);
    Route::get('/students/export', [StudentVerificationController::class, 'export']);
    Route::get('/students/{studentProfile}/documents/{type}', [StudentVerificationController::class, 'document']);
    Route::post('/students/{studentProfile}/review', [StudentVerificationController::class, 'review']);

    Route::get('/campaigns', [CampaignModerationController::class, 'index']);
    Route::get('/campaigns/filters', [CampaignModerationController::class, 'filters']);
    Route::get('/campaigns/export', [CampaignModerationController::class, 'export']);
    Route::get('/campaigns/{campaign}', [CampaignModerationController::class, 'show']);
    Route::post('/campaigns/{campaign}/review', [CampaignModerationController::class, 'review']);
    Route::post('/campaigns/{campaign}/suspend', [CampaignSuspensionController::class, 'suspend']);
    Route::post('/campaigns/{campaign}/unsuspend', [CampaignSuspensionController::class, 'unsuspend']);

    Route::get('/campaign-appeals', [CampaignSuspensionController::class, 'appeals']);
    Route::get('/campaign-appeals/export', [CampaignSuspensionController::class, 'exportAppeals']);
    Route::get('/campaign-appeals/{appeal}/attachments/{file}', [CampaignSuspensionController::class, 'appealAttachment']);
    Route::post('/campaign-appeals/{appeal}/review', [CampaignSuspensionController::class, 'reviewAppeal']);

    Route::get('/disbursements', [DisbursementController::class, 'index']);
    Route::get('/disbursements/filters', [DisbursementController::class, 'filters']);
    Route::get('/disbursements/export', [DisbursementController::class, 'export']);
    Route::post('/disbursements/{disbursement}/process', [DisbursementController::class, 'process']);

    Route::get('/reports', [ReportController::class, 'index']);
    Route::get('/reports/export', [ReportController::class, 'export']);
    Route::post('/reports/{report}/handle', [ReportController::class, 'handle']);
});
