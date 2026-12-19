<?php

namespace App\Http\Controllers\Api\WebConfig;

use App\Http\Controllers\Controller;
use App\Models\WebSetting;
use App\Services\WebConfig\WebSettingStore;
use Illuminate\Http\JsonResponse;

/** Teks situs yang dibaca semua pengunjung. */
class SiteContentController extends Controller
{
    public function __construct(private WebSettingStore $settings)
    {
    }

    /** Null bila pengumuman sedang tidak ditampilkan. */
    public function announcement(): JsonResponse
    {
        $announcement = $this->settings->get(WebSetting::ANNOUNCEMENT);

        return response()->json(['announcement' => $announcement['is_active'] ? $announcement : null]);
    }

    public function terms(): JsonResponse
    {
        return response()->json([
            'terms' => $this->settings->get(WebSetting::TERMS),
            'updated_at' => $this->settings->updatedAt(WebSetting::TERMS),
        ]);
    }

    public function contact(): JsonResponse
    {
        return response()->json(['contact' => $this->settings->get(WebSetting::CONTACT)]);
    }
}
