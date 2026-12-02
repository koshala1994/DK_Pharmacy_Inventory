<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    
    public function index()
    {
        return Category::withCount('products')->orderBy('name')->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100|unique:categories,name',
            'is_active' => 'boolean',
        ]);
        return response()->json(Category::create($data), 201);
    }

    public function update(Request $request, Category $category)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('categories', 'name')->ignore($category->id)],
            'is_active' => 'boolean',
        ]);
        $category->update($data);
        return $category;
    }

    public function destroy(Category $category)
    {
        abort_if($category->products()->exists(), 422, 'This category has products. Move or delete them first.');
        $category->delete();
        return response()->json(['message' => 'Deleted']);
    }
}
