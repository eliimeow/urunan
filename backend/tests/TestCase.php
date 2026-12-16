<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    use CreatesApplication {
        createApplication as private bootApplication;
    }

    /**
     * Pengaman: RefreshDatabase menghapus seluruh tabel, jadi test hanya boleh
     * berjalan di SQLite in-memory, tidak pernah di database pengembangan.
     */
    public function createApplication()
    {
        $app = $this->bootApplication();
        $config = $app['config'];

        if ($config->get('database.default') !== 'sqlite'
            || $config->get('database.connections.sqlite.database') !== ':memory:') {
            throw new RuntimeException('Test harus memakai SQLite in-memory. Jalankan "php artisan config:clear" lalu coba lagi.');
        }

        return $app;
    }
}
