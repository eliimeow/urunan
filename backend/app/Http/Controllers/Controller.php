<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Foundation\Bus\DispatchesJobs;
use Illuminate\Foundation\Validation\ValidatesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller as BaseController;

class Controller extends BaseController
{
    use AuthorizesRequests, DispatchesJobs, ValidatesRequests;

    /** Nilai filter opsional dari query string; null bila kosong atau bukan teks (`?category[]=`). */
    protected function filter(Request $request, string $key): ?string
    {
        $value = $request->input($key);

        return is_string($value) && trim($value) !== '' ? $value : null;
    }

    /** Kata kunci pencarian dari `?q=`; null bila kosong. */
    protected function searchFilter(Request $request): ?string
    {
        $request->validate(['q' => ['nullable', 'string', 'max:100']]);

        return $this->filter($request, 'q');
    }

    /**
     * Filter status yang boleh berisi beberapa nilai dipisah koma ("approved,rejected").
     * Dipakai tab "Riwayat" di admin yang mencakup beberapa status sekaligus.
     */
    protected function statusFilter(Request $request, string $key = 'status'): ?array
    {
        $value = $this->filter($request, $key);

        return $value === null ? null : array_values(array_filter(array_map('trim', explode(',', $value))));
    }

    /**
     * Respons daftar berhalaman: data di bawah `$key`, info halaman di bawah `meta`.
     *
     * @param  mixed  $items  Pengganti item mentah, misalnya koleksi Resource
     */
    protected function paginated(string $key, LengthAwarePaginator $page, mixed $items = null): JsonResponse
    {
        return response()->json([
            $key => $items ?? $page->items(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
        ]);
    }
}
