<?php

use App\Http\Controllers\Api\Admin\CategoryController;
use App\Http\Controllers\Api\Admin\DonationMessageController;
use App\Http\Controllers\Api\Admin\HeroCarouselController;
use App\Http\Controllers\Api\Admin\WebContentController;
use App\Http\Controllers\Api\WebConfig\SiteContentController;
use Illuminate\Support\Facades\Route;

// Publik; isi lainnya ikut di /home dan /categories
Route::get('/announcement', [SiteContentController::class, 'announcement']);
Route::get('/terms', [SiteContentController::class, 'terms']);
Route::get('/contact', [SiteContentController::class, 'contact']);

Route::prefix('admin/web-config')->middleware(['auth:sanctum', 'role:admin'])->group(function () {
    Route::prefix('hero')->group(function () {
        Route::get('/', [HeroCarouselController::class, 'show']);
        Route::put('/settings', [HeroCarouselController::class, 'updateSettings']);
        Route::put('/slides/order', [HeroCarouselController::class, 'reorder']);
        Route::post('/slides', [HeroCarouselController::class, 'store']);
        // POST, bukan PUT: PHP tidak membaca unggahan file dari PUT
        Route::post('/slides/{slide}', [HeroCarouselController::class, 'update']);
        Route::put('/slides/{slide}/active', [HeroCarouselController::class, 'setActive']);
        Route::delete('/slides/{slide}', [HeroCarouselController::class, 'destroy']);
    });

    Route::get('/announcement', [WebContentController::class, 'announcement']);
    Route::put('/announcement', [WebContentController::class, 'updateAnnouncement']);
    Route::get('/marquee', [WebContentController::class, 'marquee']);
    Route::put('/marquee', [WebContentController::class, 'updateMarquee']);
    Route::get('/faqs', [WebContentController::class, 'faqs']);
    Route::put('/faqs', [WebContentController::class, 'updateFaqs']);
    // Isinya dibaca dari /terms dan /contact yang publik
    Route::put('/terms', [WebContentController::class, 'updateTerms']);
    Route::put('/contact', [WebContentController::class, 'updateContact']);

    Route::get('/categories', [CategoryController::class, 'index']);
    Route::post('/categories', [CategoryController::class, 'store']);
    Route::put('/categories/{category}', [CategoryController::class, 'update']);
    Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);

    Route::get('/messages', [DonationMessageController::class, 'index']);
    Route::get('/messages/export', [DonationMessageController::class, 'export']);
    Route::put('/messages/{donation}', [DonationMessageController::class, 'setHidden']);
});
