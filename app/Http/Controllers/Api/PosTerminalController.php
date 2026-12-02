<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PosTerminal;
use App\Models\Sale;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PosTerminalController extends Controller
{
    // POS page: මේ location එකේ active terminals (එකක්වත් නැත්නම් P1 එකක් ඉබේම හැදෙනවා)
    public function forPos()
    {
        $b = CurrentBranch::id();

        if (!PosTerminal::where('branch_id', $b)->exists()) {
            PosTerminal::create(['branch_id' => $b, 'code' => 'P1', 'name' => 'POS 1']);
        }

        return PosTerminal::where('branch_id', $b)->where('is_active', true)
            ->orderBy('code')->get(['id', 'code', 'name']);
    }

    // Terminals page: හැම location එකකම terminals, අද දවසේ sales එක්ක
    public function index()
    {
        $today = Sale::whereDate('created_at', now()->toDateString())->where('status', 'completed')
            ->whereNotNull('terminal_id')->groupBy('terminal_id')
            ->selectRaw('terminal_id, count(*) as c, sum(total) as t')->get()->keyBy('terminal_id');

        $last = Sale::whereNotNull('terminal_id')->groupBy('terminal_id')
            ->selectRaw('terminal_id, max(created_at) as m')->pluck('m', 'terminal_id');

        return PosTerminal::with('branch:id,name,code')->orderBy('branch_id')->orderBy('code')->get()
            ->map(fn ($t) => [
                'id' => $t->id,
                'branch_id' => $t->branch_id,
                'branch_name' => $t->branch->name,
                'code' => $t->code,
                'name' => $t->name,
                'is_active' => $t->is_active,
                'next_invoice' => sprintf('%s-%s-%06d', $t->branch->code, $t->code, $t->next_no),
                'today_count' => (int) ($today[$t->id]->c ?? 0),
                'today_total' => (float) ($today[$t->id]->t ?? 0),
                'last_sale_at' => $last[$t->id] ?? null,
            ]);
    }

    public function store(Request $request)
    {
        $request->merge(['code' => strtoupper(trim((string) $request->input('code')))]);

        $data = $request->validate([
            'branch_id' => 'required|integer|exists:branches,id',
            'code' => ['required', 'string', 'max:10', 'alpha_dash',
                Rule::unique('pos_terminals', 'code')->where('branch_id', $request->input('branch_id'))],
            'name' => 'required|string|max:60',
        ]);

        return response()->json(PosTerminal::create($data), 201);
    }

    public function update(Request $request, PosTerminal $terminal)
    {
        $request->merge(['code' => strtoupper(trim((string) $request->input('code')))]);

        $data = $request->validate([
            'code' => ['required', 'string', 'max:10', 'alpha_dash',
                Rule::unique('pos_terminals', 'code')->where('branch_id', $terminal->branch_id)->ignore($terminal->id)],
            'name' => 'required|string|max:60',
            'is_active' => 'boolean',
        ]);

        $terminal->update($data);   // code වෙනස් කළොත් බලපාන්නේ අලුත් bills වලට විතරයි
        return $terminal;
    }
}