<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Byte yang bukan UTF-8 membuat PostgreSQL error 500, jadi ditolak sebelum sampai ke query. */
class EnsureValidEncoding
{
    public function handle(Request $request, Closure $next)
    {
        // json_encode gagal bila ada satu saja kunci atau nilai yang bukan UTF-8, sedalam apa pun letaknya
        if (json_encode($request->input()) === false) {
            return response()->json(['message' => 'Permintaan berisi karakter yang tidak valid.'], 400);
        }

        return $next($request);
    }
}
