<?php

namespace Tests\Concerns;

trait ReadsCsv
{
    /** @return array<int, array<string, string>>  Baris CSV dengan judul kolom sebagai kunci */
    protected function readCsv(string $url): array
    {
        $content = $this->get($url)->assertOk()->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $content);
        $stream = fopen('php://memory', 'w+');
        fwrite($stream, substr($content, 3));
        rewind($stream);
        $header = fgetcsv($stream, 0, ',', '"', '');
        $rows = [];
        while ($row = fgetcsv($stream, 0, ',', '"', '')) {
            $rows[] = array_combine($header, $row);
        }

        return $rows;
    }
}
