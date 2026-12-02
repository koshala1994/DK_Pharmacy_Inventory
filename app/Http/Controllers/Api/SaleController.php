<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\PosTerminal;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StockMovement;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SaleController extends Controller
{
    public function index(Request $request)
    {
        $branchId = CurrentBranch::id();

        $filter = function ($q, bool $withTerminal = true) use ($request, $branchId) {
            $q->where('branch_id', $branchId);
            if ($s = trim((string) $request->query('search', ''))) $q->where('invoice_no', 'like', "%$s%");
            if ($request->filled('from')) $q->whereDate('created_at', '>=', $request->query('from'));
            if ($request->filled('to')) $q->whereDate('created_at', '<=', $request->query('to'));
            if ($st = $request->query('status')) $q->where('status', $st);
            if ($withTerminal && $request->filled('terminal_id')) $q->where('terminal_id', $request->query('terminal_id'));
        };

        $list = Sale::with(['cashier:id,name', 'terminal:id,code,name'])->withCount('items');
        $filter($list);

        $sum = Sale::query();
        $filter($sum);
        $sum->where('status', 'completed');

        // terminal එකක් තෝරලා තිබුණත් අනිත් terminals වල totals පෙන්වන්න
        $grp = Sale::query();
        $filter($grp, false);
        $names = PosTerminal::where('branch_id', $branchId)->get(['id', 'code', 'name'])->keyBy('id');
        $byTerminal = $grp->where('status', 'completed')->groupBy('terminal_id')
            ->selectRaw('terminal_id, count(*) as c, sum(total) as t')->get()
            ->map(fn ($r) => [
                'terminal_id' => $r->terminal_id,
                'code' => $names[$r->terminal_id]->code ?? '-',
                'name' => $names[$r->terminal_id]->name ?? 'Other',
                'count' => (int) $r->c,
                'total' => (float) $r->t,
            ])->values();

        $page = $list->orderByDesc('id')->paginate(15);

        return response()->json($page->toArray() + [
            'summary' => [
                'count' => $sum->count(),
                'total' => (float) $sum->sum('total'),
                'by_terminal' => $byTerminal,
            ],
        ]);
    }

    public function show(Sale $sale)
    {
        abort_unless((int) $sale->branch_id === CurrentBranch::id(), 404);
        return $this->full($sale);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'terminal_id' => 'required|integer',
            'items' => 'required|array|min:1',
            'items.*.batch_id' => 'required|integer|distinct',
            'items.*.qty' => 'required|integer|min:1',
            'items.*.disc' => 'nullable|numeric|min:0',
            'items.*.disc_type' => 'nullable|in:%,Rs',
            'bill_discount_percent' => 'nullable|numeric|min:0|max:100',
            'payment_method' => 'required|in:cash,card,bank,other',
            'payment_ref' => 'nullable|string|max:60',
            'received_amount' => 'nullable|numeric|min:0',
            'rx_verified' => 'boolean',
        ]);

        $user = $request->user();
        $branchId = CurrentBranch::id();

        $terminal = PosTerminal::where('id', $data['terminal_id'])
            ->where('branch_id', $branchId)->where('is_active', true)->first();
        abort_if(!$terminal, 422, 'POS terminal එක වැරදියි. POS page එක refresh කරලා terminal එක තෝරන්න.');

        $branchCode = Branch::find($branchId)->code;

        // හැම sale එකක්ම batches lock කරන්නේ එකම පිළිවෙළට (deadlock වළක්වන්න)
        $items = collect($data['items'])->sortBy('batch_id')->values()->all();

        $hasDiscount = collect($items)->contains(fn ($i) => (float) ($i['disc'] ?? 0) > 0)
            || (float) ($data['bill_discount_percent'] ?? 0) > 0;
        abort_if($hasDiscount && !$user->can('pos.sale.discount'), 403, 'Discount දෙන්න ඔබට අවසර නැහැ.');

        $sale = DB::transaction(function () use ($data, $items, $user, $branchId, $terminal, $branchCode) {
            $today = now()->toDateString();
            $lines = [];
            $needsRx = false;

            // 1) validate + batches lock + ගණනය
            foreach ($items as $it) {
                $batch = ProductBatch::where('id', $it['batch_id'])
                    ->where('branch_id', $branchId)->lockForUpdate()->first();
                abort_if(!$batch, 422, 'Batch එකක් මේ location එකේ නැහැ. POS එක refresh කරන්න.');

                $product = Product::withTrashed()->find($batch->product_id);
                abort_if(!$product || $product->trashed() || !$product->is_active, 422, 'Product එකක් දැන් active නැහැ. POS එක refresh කරන්න.');
                abort_if($batch->expiry_date < $today, 422, "{$product->name} (Batch {$batch->batch_no}) expire වෙලා.");
                abort_if($batch->qty_on_hand < $it['qty'], 422, "{$product->name} (Batch {$batch->batch_no}): තියෙන්නේ {$batch->qty_on_hand} යි.");

                $qty = (int) $it['qty'];
                $price = (float) $batch->selling_price;            // මිල ගන්නේ DB එකෙන්
                $gross = round($qty * $price, 2);
                $type = $it['disc_type'] ?? '%';
                $val = (float) ($it['disc'] ?? 0);
                $raw = $type === '%' ? $gross * min($val, 100) / 100 : $val;
                $disc = round(min(max($raw, 0), $gross), 2);

                $needsRx = $needsRx || $product->requires_prescription;

                $lines[] = [
                    'batch' => $batch, 'product' => $product, 'qty' => $qty, 'price' => $price,
                    'gross' => $gross, 'type' => $type, 'val' => $val, 'disc' => $disc,
                    'net' => round($gross - $disc, 2),
                ];
            }

            abort_if($needsRx && empty($data['rx_verified']), 422, 'Prescription medicines තියෙනවා. Prescription පරීක්ෂා කළා කියලා tick කරන්න.');

            // 2) totals
            $gross = round(array_sum(array_column($lines, 'gross')), 2);
            $itemDisc = round(array_sum(array_column($lines, 'disc')), 2);
            $net = round($gross - $itemDisc, 2);
            $pct = (float) ($data['bill_discount_percent'] ?? 0);
            $billDisc = round($net * $pct / 100, 2);
            $total = round($net - $billDisc, 2);

            $method = $data['payment_method'];
            if ($method === 'cash') {
                $received = round((float) ($data['received_amount'] ?? 0), 2);
                abort_if($received < $total, 422, 'Received amount එක total එකට වඩා අඩුයි.');
                $change = round($received - $total, 2);
            } else {
                $received = $total;
                $change = 0;
            }

            // 3) Bill අංකය: terminal එකේ counter එක lock කරලා ගන්නවා (gap නැහැ, conflict නැහැ)
            $t = PosTerminal::where('id', $terminal->id)->lockForUpdate()->first();
            $no = (int) $t->next_no;
            $t->update(['next_no' => $no + 1]);
            $invoice = sprintf('%s-%s-%06d', $branchCode, $t->code, $no);

            // 4) save
            $sale = Sale::create([
                'invoice_no' => $invoice,
                'branch_id' => $branchId,
                'terminal_id' => $t->id,
                'user_id' => $user->id,
                'subtotal' => $gross,
                'item_discount_total' => $itemDisc,
                'bill_discount_percent' => $pct,
                'bill_discount_amount' => $billDisc,
                'total' => $total,
                'payment_method' => $method,
                'payment_ref' => $data['payment_ref'] ?? null,
                'received_amount' => $received,
                'change_amount' => $change,
                'rx_verified' => (bool) ($data['rx_verified'] ?? false),
                'status' => 'completed',
            ]);

            foreach ($lines as $l) {
                $b = $l['batch'];
                $p = $l['product'];

                $b->decrement('qty_on_hand', $l['qty']);

                SaleItem::create([
                    'sale_id' => $sale->id,
                    'product_id' => $p->id,
                    'batch_id' => $b->id,
                    'product_name' => $p->name,
                    'strength' => $p->strength,
                    'dosage_form' => $p->dosage_form,
                    'batch_no' => $b->batch_no,
                    'expiry_date' => $b->expiry_date,
                    'qty' => $l['qty'],
                    'unit_price' => $l['price'],
                    'cost_price' => $b->cost_price,
                    'discount_type' => $l['type'],
                    'discount_value' => $l['val'],
                    'discount_amount' => $l['disc'],
                    'line_total' => $l['net'],
                ]);

                StockMovement::create([
                    'product_id' => $p->id,
                    'batch_id' => $b->id,
                    'branch_id' => $branchId,
                    'type' => 'sale',
                    'qty' => -$l['qty'],
                    'ref_type' => 'sale',
                    'ref_id' => $sale->id,
                    'user_id' => $user->id,
                ]);
            }

            return $sale;
        }, 3);   // deadlock උනොත් 3 වතාවක් auto retry

        return response()->json($this->full($sale), 201);
    }

    // Void: stock එක ආපහු batch එකටම
    public function void(Request $request, Sale $sale)
    {
        $request->validate(['reason' => 'required|string|max:500']);
        abort_unless((int) $sale->branch_id === CurrentBranch::id(), 404);

        $userId = $request->user()->id;

        DB::transaction(function () use ($sale, $request, $userId) {
            $s = Sale::with('items')->lockForUpdate()->find($sale->id);
            abort_unless($s->status === 'completed', 422, 'මේ sale එක දැනටමත් void කරලා.');

            foreach ($s->items->sortBy('batch_id') as $it) {
                $batch = ProductBatch::lockForUpdate()->find($it->batch_id);
                $batch->increment('qty_on_hand', $it->qty);

                StockMovement::create([
                    'product_id' => $it->product_id,
                    'batch_id' => $batch->id,
                    'branch_id' => $s->branch_id,
                    'type' => 'sale_void',
                    'qty' => $it->qty,
                    'ref_type' => 'sale',
                    'ref_id' => $s->id,
                    'user_id' => $userId,
                ]);
            }

            $s->update([
                'status' => 'voided',
                'void_reason' => $request->input('reason'),
                'voided_by' => $userId,
                'voided_at' => now(),
            ]);
        }, 3);

        return $this->full($sale);
    }

    private function full(Sale $sale)
    {
        return $sale->fresh()->load(['items', 'branch:id,name,address,phone', 'cashier:id,name', 'terminal:id,code,name']);
    }
}