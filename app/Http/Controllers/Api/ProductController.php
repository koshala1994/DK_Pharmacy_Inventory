<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $q = Product::with('category:id,name');

        if ($s = trim((string) $request->query('search', ''))) {
            $q->where(function ($w) use ($s) {
                $w->where('name', 'like', "%$s%")
                  ->orWhere('generic_name', 'like', "%$s%")
                  ->orWhere('barcode', 'like', "%$s%")
                  ->orWhere('code', 'like', "%$s%");
            });
        }
        if ($request->filled('category_id')) {
            $q->where('category_id', $request->query('category_id'));
        }
        if ($request->query('status') === 'active') $q->where('is_active', true);
        if ($request->query('status') === 'inactive') $q->where('is_active', false);

        return $q->orderBy('name')->paginate(min((int) $request->query('per_page', 15), 100));
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $product = Product::create($data);
        $product->update(['code' => 'P' . str_pad($product->id, 5, '0', STR_PAD_LEFT)]);

        return response()->json($product->load('category:id,name'), 201);
    }

    public function show(Product $product)
    {
        return $product->load('category:id,name');
    }

    public function update(Request $request, Product $product)
    {
        $data = $request->validate($this->rules($product));

        // price වෙනස් කරන්න permission නැත්නම් prices නොවෙනස්ව තියෙනවා
        if (!$request->user()->can('products.product.price_edit')) {
            unset($data['cost_price'], $data['selling_price']);
        }

        $product->update($data);
        return $product->load('category:id,name');
    }

    public function destroy(Product $product)
    {
        $product->delete(); // soft delete
        return response()->json(['message' => 'Deleted']);
    }

    private function rules(?Product $product = null): array
    {
        return [
            'name' => 'required|string|max:150',
            'generic_name' => 'nullable|string|max:150',
            'strength' => 'nullable|string|max:50',
            'dosage_form' => 'required|string|max:50',
            'unit' => 'required|string|max:30',
            'category_id' => 'nullable|exists:categories,id',
            'manufacturer' => 'nullable|string|max:150',
            'barcode' => [
                'nullable', 'string', 'max:64',
                Rule::unique('products', 'barcode')->ignore($product?->id)->whereNull('deleted_at'),
            ],
            'cost_price' => 'required|numeric|min:0',
            'selling_price' => 'required|numeric|min:0',
            'reorder_level' => 'nullable|integer|min:0',
            'rack' => 'nullable|string|max:50',
            'requires_prescription' => 'boolean',
            'is_controlled' => 'boolean',
            'is_active' => 'boolean',
            'notes' => 'nullable|string|max:1000',
        ];
    }
}
