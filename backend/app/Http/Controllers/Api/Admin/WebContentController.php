<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateAnnouncementRequest;
use App\Http\Requests\Admin\UpdateFaqsRequest;
use App\Models\WebSetting;
use App\Services\WebConfig\WebSettingStore;
use Illuminate\Http\JsonResponse;

/** Teks situs yang dikelola admin: pengumuman dan FAQ. */
class WebContentController extends Controller
{
    public function __construct(private WebSettingStore $settings)
    {
    }

    public function announcement(): JsonResponse
    {
        return response()->json(['announcement' => $this->settings->get(WebSetting::ANNOUNCEMENT)]);
    }

    public function updateAnnouncement(UpdateAnnouncementRequest $request): JsonResponse
    {
        $this->settings->put(
            $request->user(),
            WebSetting::ANNOUNCEMENT,
            $request->safe()->only(['tone', 'message', 'link_label', 'target', 'href'])
                + ['is_active' => $request->boolean('is_active'), 'message' => null, 'link_label' => null, 'href' => null],
            'announcement.updated'
        );

        return response()->json(['message' => 'Pengumuman disimpan. Muat ulang halaman untuk melihatnya.']);
    }

    public function faqs(): JsonResponse
    {
        return response()->json(['faqs' => $this->settings->get(WebSetting::FAQS)]);
    }

    public function updateFaqs(UpdateFaqsRequest $request): JsonResponse
    {
        $this->settings->put($request->user(), WebSetting::FAQS, array_values($request->validated()['faqs']), 'faqs.updated');

        return response()->json(['message' => 'FAQ disimpan.']);
    }
}
