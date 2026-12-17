<?php

namespace App\Http\Controllers\Api\File;

use App\Http\Controllers\Controller;
use App\Services\Support\FileStorage;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class FileController extends Controller
{
    public function __construct(private FileStorage $files)
    {
    }

    /** File publik bisa dipakai tag <img> tanpa token. File privat tidak pernah lewat sini. */
    public function show(Request $request, string $file): Response
    {
        return $this->files->publicResponse($file, $request->header('If-None-Match'));
    }
}
