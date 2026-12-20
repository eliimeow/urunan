<?php

use Illuminate\Support\Facades\Route;

// Backend ini hanya API, jadi yang membuka domainnya langsung diarahkan ke situs
Route::get('/', fn () => redirect()->away((string) config('app.frontend_url')));
