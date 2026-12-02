<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PosDraft;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;

class PosDraftController extends Controller
{
    // login වුණාම / POS open කළාම: අවසන් නොකළ bill එක
    public function show(Request $request)
    {
        $d = PosDraft::where('branch_id', CurrentBranch::id())
            ->where('user_id', $request->user()->id)->first();

        return response()->json($d ? ['data' => $d->data, 'updated_at' => $d->updated_at] : null);
    }

    // cart එක වෙනස් වෙද්දී auto-save (upsert)
    public function save(Request $request)
    {
        $data = $request->validate([
            'terminal_id' => 'nullable|integer',
            'discount' => 'nullable|numeric|min:0|max:100',
            'cart' => 'required|array|min:1|max:300',
            'cart.*.key' => 'required|integer',            // batch id
            'cart.*.qty' => 'required|integer|min:1',
            'cart.*.disc' => 'nullable|numeric|min:0',
            'cart.*.discType' => 'nullable|in:%,Rs',
        ]);

        PosDraft::updateOrCreate(
            ['branch_id' => CurrentBranch::id(), 'user_id' => $request->user()->id],
            [
                'terminal_id' => $data['terminal_id'] ?? null,
                'data' => ['discount' => $data['discount'] ?? 0, 'cart' => $data['cart']],
            ]
        );

        return response()->json(['ok' => true]);
    }

    // sale එක ඉවර වුණාම / New Sale / Hold
    public function clear(Request $request)
    {
        PosDraft::where('branch_id', CurrentBranch::id())
            ->where('user_id', $request->user()->id)->delete();

        return response()->json(['ok' => true]);
    }
}