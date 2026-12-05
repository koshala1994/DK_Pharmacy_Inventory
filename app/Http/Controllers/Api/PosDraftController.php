<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PosDraft;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;

class PosDraftController extends Controller
{
    public function show(Request $request)
    {
        $d = PosDraft::where('branch_id', CurrentBranch::id())
            ->where('user_id', $request->user()->id)->first();

        return response()->json($d ? ['data' => $d->data, 'updated_at' => $d->updated_at] : null);
    }

    public function save(Request $request)
    {
        $data = $request->validate([
            'terminal_id' => 'nullable|integer',
            'discount' => 'nullable|numeric|min:0|max:100',
            'prescription' => 'nullable|array',
            'prescription.id' => 'required_with:prescription|integer',
            'prescription.rx_no' => 'nullable|string|max:30',
            'cart' => 'required|array|min:1|max:300',
            'cart.*.key' => 'required|integer',
            'cart.*.qty' => 'required|integer|min:1',
            'cart.*.disc' => 'nullable|numeric|min:0',
            'cart.*.discType' => 'nullable|in:%,Rs',
        ]);

        PosDraft::updateOrCreate(
            ['branch_id' => CurrentBranch::id(), 'user_id' => $request->user()->id],
            [
                'terminal_id' => $data['terminal_id'] ?? null,
                'data' => [
                    'discount' => $data['discount'] ?? 0,
                    'prescription' => $data['prescription'] ?? null,
                    'cart' => $data['cart'],
                ],
            ]
        );

        return response()->json(['ok' => true]);
    }

    public function clear(Request $request)
    {
        PosDraft::where('branch_id', CurrentBranch::id())
            ->where('user_id', $request->user()->id)->delete();

        return response()->json(['ok' => true]);
    }
}