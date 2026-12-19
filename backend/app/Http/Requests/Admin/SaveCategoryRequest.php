<?php

namespace App\Http\Requests\Admin;

use App\Models\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveCategoryRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:80', Rule::unique('categories', 'name')->ignore($this->route('category'))],
            'icon' => ['required', Rule::in(Category::ICONS)],
            'is_active' => ['required', 'boolean'],
        ];
    }
}
