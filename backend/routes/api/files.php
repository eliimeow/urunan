<?php

use App\Http\Controllers\Api\File\FileController;
use Illuminate\Support\Facades\Route;

Route::get('/files/{file}', [FileController::class, 'show'])->whereUuid('file');
