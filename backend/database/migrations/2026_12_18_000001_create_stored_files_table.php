<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Semua file unggahan (foto profil, sampul, galeri, bukti transfer, KTM, dokumen) disimpan
     * di sini sebagai bytea. Tabel lain hanya menyimpan referensinya, sehingga kolom biner besar
     * tidak ikut terbaca saat tabel itu di-query.
     */
    public function up(): void
    {
        Schema::create('stored_files', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('visibility', 10);
            $table->string('directory', 100);
            $table->string('mime_type', 100);
            $table->unsignedInteger('size');
            $table->string('checksum', 64);
            $table->binary('data');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stored_files');
    }
};
