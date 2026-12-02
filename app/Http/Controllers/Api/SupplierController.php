<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function index()
    {
        return Supplier::orderBy('name')->get();
    }

    public function store(Request $request)
    {
        $data = $this->clean($request->validate($this->rules()));
        return response()->json(Supplier::create($data), 201);
    }

    public function update(Request $request, Supplier $supplier)
    {
        $supplier->update($this->clean($request->validate($this->rules())));
        return $supplier;
    }

    public function destroy(Supplier $supplier)
    {
        abort_if($supplier->purchases()->exists(), 422, 'This supplier has purchases and cannot be deleted. Mark it inactive instead.');
        $supplier->delete();
        return response()->json(['message' => 'Deleted']);
    }

    private function clean(array $data): array
    {
        if ($data['payment_type'] === 'cash') {
            $data['credit_period_days'] = null;
        }
        return $data;
    }

    private function rules(): array
    {
        return [
            'name' => 'required|string|max:150',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:150',
            'address' => 'nullable|string|max:500',
            'bank_name' => 'nullable|string|max:100',
            'bank_branch' => 'nullable|string|max:100',
            'account_name' => 'nullable|string|max:150',
            'account_no' => 'nullable|string|max:50',
            'payment_type' => 'required|in:cash,credit',
            'credit_period_days' => 'required_if:payment_type,credit|nullable|integer|min:1|max:365',
            'is_active' => 'boolean',
        ];
    }
}