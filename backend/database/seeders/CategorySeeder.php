<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Makanan & Kebutuhan Harian', 'slug' => 'makanan-kebutuhan-harian', 'icon' => 'utensils'],
            ['name' => 'Kesehatan & Pengobatan', 'slug' => 'kesehatan-pengobatan', 'icon' => 'heart-pulse'],
            ['name' => 'Darurat & Bencana', 'slug' => 'darurat-bencana', 'icon' => 'siren'],
            ['name' => 'Biaya Kuliah & Pendidikan', 'slug' => 'biaya-kuliah-pendidikan', 'icon' => 'graduation-cap'],
            ['name' => 'Tempat Tinggal', 'slug' => 'tempat-tinggal', 'icon' => 'home'],
            ['name' => 'Lainnya', 'slug' => 'lainnya', 'icon' => 'ellipsis'],
        ];

        foreach ($categories as $cat) {
            Category::updateOrCreate(['slug' => $cat['slug']], $cat + ['is_active' => true]);
        }
    }
}
