<?php

namespace App\Http\Requests\Concerns;

use Illuminate\Support\Str;

/** PostgreSQL membedakan huruf besar, jadi tanpa ini Budi@x.com lolos walau budi@x.com sudah terdaftar. */
trait LowercasesEmail
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower($this->input('email'))]);
        }
    }
}
