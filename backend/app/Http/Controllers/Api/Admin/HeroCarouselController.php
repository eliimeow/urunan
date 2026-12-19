<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveHeroSlideRequest;
use App\Http\Requests\Admin\UpdateHeroSettingsRequest;
use App\Models\HeroSlide;
use App\Services\WebConfig\HeroCarouselService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HeroCarouselController extends Controller
{
    public function __construct(private HeroCarouselService $hero)
    {
    }

    public function show(): JsonResponse
    {
        return response()->json($this->hero->forAdmin());
    }

    public function updateSettings(UpdateHeroSettingsRequest $request): JsonResponse
    {
        $this->hero->updateSettings($request->user(), [
            'autoplay' => $request->boolean('autoplay'),
            'interval_seconds' => (int) $request->input('interval_seconds'),
            'max_slides' => (int) $request->input('max_slides'),
        ]);

        return response()->json(['message' => 'Pengaturan carousel disimpan.']);
    }

    public function store(SaveHeroSlideRequest $request): JsonResponse
    {
        $slide = $this->hero->create($request->user(), $request->slideData(), $request->file('image'));

        return response()->json(['message' => 'Slide ditambahkan.', 'slide' => $slide], 201);
    }

    public function update(SaveHeroSlideRequest $request, HeroSlide $slide): JsonResponse
    {
        $slide = $this->hero->update(
            $request->user(),
            $slide,
            $request->slideData(),
            $request->file('image'),
            $request->boolean('remove_image')
        );

        return response()->json(['message' => 'Slide diperbarui.', 'slide' => $slide]);
    }

    public function setActive(Request $request, HeroSlide $slide): JsonResponse
    {
        $request->validate(['is_active' => ['required', 'boolean']]);
        $this->hero->setActive($request->user(), $slide, $request->boolean('is_active'));

        return response()->json(['message' => 'Status slide diperbarui.']);
    }

    public function reorder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer', 'distinct'],
        ]);
        $this->hero->reorder($request->user(), array_map('intval', $data['ids']));

        return response()->json(['message' => 'Urutan slide disimpan.']);
    }

    public function destroy(Request $request, HeroSlide $slide): JsonResponse
    {
        $this->hero->delete($request->user(), $slide);

        return response()->json(['message' => 'Slide dihapus.']);
    }
}
