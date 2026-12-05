<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HeldSale;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;

class HeldSaleController extends Controller
{
    // මේ location එකේ හැම held bill එකක්ම (ඕනෑම PC එකකින් resume කරන්න)
    public function index()
    {
        return HeldSale::with('user:id,name')->where('branch_id', CurrentBranch::id())
            ->orderBy('id')->get()
            ->map(fn ($h) => [
                'id' => $h->id,
                'no' => 'H-' . str_pad($h->id, 4, '0', STR_PAD_LEFT),
                'created_at' => $h->created_at,
                'user' => $h->user?->name,
                'cart' => $h->data['cart'] ?? [],
                'discount' => $h->data['discount'] ?? 0,
                'prescription' => $h->data['prescription'] ?? null,
            ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'terminal_id' => 'nullable|integer',
            'discount' => 'nullable|numeric|min:0|max:100',
            'cart' => 'required|array|min:1|max:300',
            'cart.*.key' => 'required|integer',
            'cart.*.qty' => 'required|integer|min:1',
            'prescription' => 'nullable|array',
        ]);

        $h = HeldSale::create([
            'branch_id' => CurrentBranch::id(),
            'user_id' => $request->user()->id,
            'terminal_id' => $request->input('terminal_id'),
            'data' => [
                'cart' => $request->input('cart'),            // lines ඔක්කොම (නම, මිල ආදිය පෙන්වන්න)
                'discount' => (float) $request->input('discount', 0),
                'prescription' => $request->input('prescription'),
            ],
        ]);

        return response()->json(['id' => $h->id], 201);
    }

    public function destroy(HeldSale $heldSale)
    {
        abort_unless((int) $heldSale->branch_id === CurrentBranch::id(), 404);
        $heldSale->delete();
        return response()->json(['ok' => true]);
    }
}