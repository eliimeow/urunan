<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateAnnouncementRequest;
use App\Http\Requests\Admin\UpdateContactRequest;
use App\Http\Requests\Admin\UpdateFaqsRequest;
use App\Http\Requests\Admin\UpdateMarqueeRequest;
use App\Http\Requests\Admin\UpdateTermsRequest;
use App\Models\WebSetting;
use App\Services\WebConfig\WebSettingStore;
use Illuminate\Http\JsonResponse;

/** Teks situs yang dikelola admin: pengumuman, marquee donasi, FAQ, syarat dan ketentuan, serta kontak. */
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

    public function marquee(): JsonResponse
    {
        return response()->json(['marquee' => $this->settings->get(WebSetting::MARQUEE)]);
    }

    public function updateMarquee(UpdateMarqueeRequest $request): JsonResponse
    {
        $this->settings->put(
            $request->user(),
            WebSetting::MARQUEE,
            ['is_active' => $request->boolean('is_active'), 'limit' => $request->integer('limit')] + $request->validated(),
            'marquee.updated'
        );

        return response()->json(['message' => 'Marquee donasi disimpan.']);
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

    public function updateTerms(UpdateTermsRequest $request): JsonResponse
    {
        $this->settings->put($request->user(), WebSetting::TERMS, array_values($request->validated()['terms']), 'terms.updated');

        return response()->json(['message' => 'Syarat dan ketentuan disimpan.']);
    }

    public function updateContact(UpdateContactRequest $request): JsonResponse
    {
        $this->settings->put($request->user(), WebSetting::CONTACT, $request->validated(), 'contact.updated');

        return response()->json(['message' => 'Kontak disimpan. Muat ulang halaman untuk melihatnya di footer.']);
    }
}
