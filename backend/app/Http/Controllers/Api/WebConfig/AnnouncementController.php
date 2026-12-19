<?php

namespace App\Http\Controllers\Api\WebConfig;

use App\Http\Controllers\Controller;
use App\Models\WebSetting;
use App\Services\WebConfig\WebSettingStore;
use Illuminate\Http\JsonResponse;

/** Pengumuman untuk semua pengunjung; null bila sedang tidak ditampilkan. */
class AnnouncementController extends Controller
{
    public function __invoke(WebSettingStore $settings): JsonResponse
    {
        $announcement = $settings->get(WebSetting::ANNOUNCEMENT);

        return response()->json(['announcement' => $announcement['is_active'] ? $announcement : null]);
    }
}
