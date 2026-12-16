<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

/**
 * Pelanggaran aturan bisnis yang pesannya aman ditampilkan ke pengguna.
 * Lempar dari service; Laravel otomatis mengubahnya menjadi respons JSON.
 */
class ApiException extends RuntimeException
{
    /** @param  array<string, mixed>  $extra  Data tambahan di body respons */
    public function __construct(string $message, private int $status = 422, private array $extra = [])
    {
        parent::__construct($message);
    }

    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage()] + $this->extra, $this->status);
    }
}
