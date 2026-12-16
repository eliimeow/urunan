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

    /** Nilai filter opsional dari query string; null bila kosong. */
    protected function filter(Request $request, string $key): ?string
    {
        return $request->filled($key) ? $request->string($key)->toString() : null;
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
