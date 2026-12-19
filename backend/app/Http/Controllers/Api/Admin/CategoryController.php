<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveCategoryRequest;
use App\Models\Category;
use App\Services\WebConfig\CategoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function __construct(private CategoryService $categories)
    {
    }

    public function index(): JsonResponse
    {
        return response()->json(['categories' => $this->categories->all()]);
    }

    public function store(SaveCategoryRequest $request): JsonResponse
    {
        $this->categories->create($request->user(), $request->validated());

        return response()->json(['message' => 'Kategori ditambahkan.'], 201);
    }

    public function update(SaveCategoryRequest $request, Category $category): JsonResponse
    {
        $this->categories->update($request->user(), $category, $request->validated());

        return response()->json(['message' => 'Kategori diperbarui.']);
    }

    public function destroy(Request $request, Category $category): JsonResponse
    {
        $this->categories->delete($request->user(), $category);

        return response()->json(['message' => 'Kategori dihapus.']);
    }
}
