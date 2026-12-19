<?php

namespace App\Http\Requests\Admin;

use App\Models\Campaign;
use App\Models\HeroSlide;
use App\Services\Support\SafeLink;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Dipakai untuk menambah dan mengubah slide; isi form selalu dikirim lengkap. */
class SaveHeroSlideRequest extends FormRequest
{
    private const MAX_CTAS_PER_PLACEMENT = 2;

    public function rules(): array
    {
        return [
            'label' => ['required', 'string', 'max:50'],
            'headline' => ['required', 'string', 'max:90'],
            'headline_highlight' => ['nullable', 'string', 'max:16'],
            'description' => ['required', 'string', 'max:250'],
            'image' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
            'remove_image' => ['nullable', 'boolean'],
            'illustration' => ['nullable', Rule::in(HeroSlide::ILLUSTRATIONS)],
            'campaign_id' => ['nullable', 'integer'],
            'card_title' => ['nullable', 'string', 'max:120'],
            'card_info' => ['nullable', 'string', 'max:120'],
            'is_active' => ['required', 'boolean'],
            'ctas' => ['required', 'array', 'min:1'],
            'ctas.*.placement' => ['required', Rule::in(HeroSlide::CTA_PLACEMENTS)],
            'ctas.*.label' => ['required', 'string', 'max:30'],
            'ctas.*.target' => ['required', Rule::in(SafeLink::TARGETS)],
            'ctas.*.href' => ['required', 'string', 'max:500'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            // Pemeriksaan di bawah menganggap bentuk datanya sudah benar
            if ($validator->errors()->isEmpty()) {
                $this->checkHeadline($validator);
                $this->checkCampaign($validator);
                $this->checkCtas($validator);
                $this->checkVisual($validator);
            }
        });
    }

    /** @return array<string, mixed>  Kolom slide saja; gambar ditangani terpisah */
    public function slideData(): array
    {
        $fields = ['label', 'headline', 'headline_highlight', 'description', 'illustration', 'campaign_id', 'card_title', 'card_info'];

        // Kolom yang dikosongkan tidak ikut terkirim, jadi harus ditulis null agar nilai lamanya hilang
        return $this->safe()->only($fields) + array_fill_keys($fields, null) + [
            'ctas' => array_values($this->validated('ctas')),
            'is_active' => $this->boolean('is_active'),
        ];
    }

    private function checkHeadline(Validator $validator): void
    {
        $highlight = $this->input('headline_highlight');
        if ($highlight && !str_ends_with($this->input('headline'), $highlight)) {
            $validator->errors()->add('headline_highlight', 'Teks yang digarisbawahi harus sama dengan akhir judul.');
        }
    }

    private function checkCampaign(Validator $validator): void
    {
        $id = $this->input('campaign_id');
        // Slide lama tetap bisa disunting walau kampanyenya sudah berakhir
        if ($id && (int) $id !== $this->slide()?->campaign_id && !Campaign::open()->whereKey($id)->exists()) {
            $validator->errors()->add('campaign_id', 'Pilih kampanye yang masih menerima donasi.');
        }
    }

    private function checkCtas(Validator $validator): void
    {
        $ctas = $this->input('ctas');

        foreach ($ctas as $i => $cta) {
            if ($error = SafeLink::error($cta['target'], $cta['href'])) {
                $validator->errors()->add("ctas.{$i}.href", $error);
            }
        }

        foreach (array_count_values(array_column($ctas, 'placement')) as $count) {
            if ($count > self::MAX_CTAS_PER_PLACEMENT) {
                $validator->errors()->add('ctas', 'Maksimal ' . self::MAX_CTAS_PER_PLACEMENT . ' tombol di tiap sisi.');
            }
        }
    }

    /** Kolom kanan tidak boleh kosong, dan tombol kartu butuh kartunya. */
    private function checkVisual(Validator $validator): void
    {
        $keepsImage = $this->slide()?->image && !$this->boolean('remove_image');
        $hasCard = $this->input('campaign_id') || $this->input('card_title') || $this->hasFile('image') || $keepsImage;

        if (!$hasCard && !$this->input('illustration')) {
            $validator->errors()->add('illustration', 'Pilih ilustrasi, gambar, atau kampanye untuk sisi kanan.');
        }
        if (!$hasCard && in_array('card', array_column($this->input('ctas'), 'placement'), true)) {
            $validator->errors()->add('ctas', 'Tombol kartu membutuhkan kampanye, gambar, atau judul kartu.');
        }
    }

    private function slide(): ?HeroSlide
    {
        return $this->route('slide');
    }

    public function attributes(): array
    {
        return [
            'label' => 'Label',
            'headline' => 'Judul utama',
            'headline_highlight' => 'Teks yang digarisbawahi',
            'description' => 'Deskripsi',
            'illustration' => 'Ilustrasi',
            'card_title' => 'Judul kartu',
            'card_info' => 'Info tambahan',
            'ctas' => 'Tombol',
            'ctas.*.label' => 'Teks tombol',
            'ctas.*.href' => 'Tujuan tombol',
        ];
    }

    public function messages(): array
    {
        return ['ctas.required' => 'Tambahkan minimal satu tombol.'];
    }
}
