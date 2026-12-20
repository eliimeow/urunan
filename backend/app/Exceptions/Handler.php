<?php

namespace App\Exceptions;

use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Throwable;

class Handler extends ExceptionHandler
{
    /**
     * A list of exception types with their corresponding custom log levels.
     *
     * @var array<class-string<\Throwable>, \Psr\Log\LogLevel::*>
     */
    protected $levels = [
        //
    ];

    /**
     * A list of the exception types that are not reported.
     *
     * @var array<int, class-string<\Throwable>>
     */
    protected $dontReport = [
        ApiException::class,
    ];

    /**
     * A list of the inputs that are never flashed to the session on validation exceptions.
     *
     * @var array<int, string>
     */
    protected $dontFlash = [
        'current_password',
        'password',
        'password_confirmation',
    ];

    /**
     * Register the exception handling callbacks for the application.
     *
     * @return void
     */
    public function register()
    {
        // Pesan bawaannya berbahasa Inggris dan memuat nama kelas model atau route
        $this->renderable(function (NotFoundHttpException $e, Request $request) {
            return $this->shouldReturnJson($request, $e)
                ? response()->json(['message' => 'Data tidak ditemukan.'], 404)
                : null;
        });

        $this->renderable(function (ThrottleRequestsException $e) {
            $headers = $e->getHeaders();

            return response()->json(
                ['message' => "Terlalu banyak permintaan. Coba lagi dalam {$headers['Retry-After']} detik."],
                429,
                $headers
            );
        });
    }

    /** Klien yang tidak mengirim header Accept tetap mendapat JSON, bukan pengalihan ke halaman yang tidak ada. */
    protected function shouldReturnJson($request, Throwable $e): bool
    {
        return $request->is('api/*') || parent::shouldReturnJson($request, $e);
    }
}
