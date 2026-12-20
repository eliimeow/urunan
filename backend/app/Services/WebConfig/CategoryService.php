<?php

namespace App\Services\WebConfig;

use App\Exceptions\ApiException;
use App\Models\Category;
use App\Models\User;
use App\Services\Support\AuditLogger;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Kategori kampanye yang dikelola admin. */
class CategoryService
{
    private const FIELDS = ['name', 'icon', 'is_active'];

    public function __construct(private AuditLogger $audit)
    {
    }

    /** @return Collection<int, Category> */
    public function all(): Collection
    {
        return Category::withCount('campaigns')->orderBy('id')->get();
    }

    public function create(User $admin, array $data): void
    {
        DB::transaction(function () use ($admin, $data) {
            $category = Category::create($data + ['slug' => $this->uniqueSlug($data['name'])]);
            $this->audit->record($admin, 'category.created', $category, null, $category->only(self::FIELDS));
        });
    }

    /** Slug tidak ikut berubah, agar tautan filter yang sudah dibagikan tetap berlaku. */
    public function update(User $admin, Category $category, array $data): void
    {
        DB::transaction(function () use ($admin, $category, $data) {
            $old = $category->only(self::FIELDS);
            $category->update($data);
            $this->audit->record($admin, 'category.updated', $category, $old, $category->only(self::FIELDS));
        });
    }

    public function delete(User $admin, Category $category): void
    {
        // Kampanye yang sudah dihapus masih merujuk kategorinya
        if ($category->campaigns()->withTrashed()->exists()) {
            throw new ApiException('Kategori ini sudah dipakai kampanye. Nonaktifkan saja agar tidak bisa dipilih lagi.', 409);
        }

        DB::transaction(function () use ($admin, $category) {
            $category->delete();
            $this->audit->record($admin, 'category.deleted', $category, $category->only(self::FIELDS));
        });
    }

    private function uniqueSlug(string $name): string
    {
        // Dibatasi karena simbol bisa memanjang di slug ("@" menjadi "at"); kolomnya 100 karakter
        $slug = Str::limit(Str::slug($name), 90, '') ?: 'kategori';

        return Category::where('slug', $slug)->exists() ? $slug . '-' . Str::lower(Str::random(5)) : $slug;
    }
}
