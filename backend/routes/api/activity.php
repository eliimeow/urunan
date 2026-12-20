<?php

use App\Http\Controllers\Api\Activity\ActivityController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->get('/my/activities', [ActivityController::class, 'index']);
