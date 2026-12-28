<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Customer;
use App\Models\PosTerminal;
use App\Models\Prescription;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SaleReturn;
use App\Models\SaleReturnItem;
use App\Models\StockMovement;
use App\Services\CustomerAccount;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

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
            if ($request->filled('customer_id')) $q->where('customer_id', $request->query('customer_id'));
            if ($withTerminal && $request->filled('terminal_id')) $q->where('terminal_id', $request->query('terminal_id'));
        };

        $list = Sale::with(['cashier:id,name', 'terminal:id,code,name', 'customer:id,code,name'])->withCount('items');
        $filter($list);

        $sum = Sale::query();
        $filter($sum);
        $sum->where('status', 'completed');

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

        // returns (දිනයට අනුව)
        $ret = SaleReturn::where('branch_id', $branchId);
        if ($request->filled('from')) $ret->whereDate('created_at', '>=', $request->query('from'));
        if ($request->filled('to')) $ret->whereDate('created_at', '<=', $request->query('to'));
        $returns = (float) $ret->sum('refund_total');
        $total = (float) $sum->sum('total');

        $page = $list->orderByDesc('id')->paginate(15);

        return response()->json($page->toArray() + [
            'summary' => [
                'count' => $sum->count(),
                'total' => $total,
                'credit' => (float) $sum->sum('credit_amount'),
                'returns' => $returns,
                'net' => round($total - $returns, 2),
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
            'customer_id' => 'nullable|integer',
            'prescription_id' => 'nullable|integer',
            'items' => 'required|array|min:1',
            'items.*.batch_id' => 'required|integer|distinct',
            'items.*.qty' => 'required|integer|min:1',
            'items.*.disc' => 'nullable|numeric|min:0',
            'items.*.disc_type' => 'nullable|in:%,Rs',
            'bill_discount_percent' => 'nullable|numeric|min:0|max:100',
            'payment_method' => 'required|in:cash,card,bank,other,credit',
            'payment_ref' => 'nullable|string|max:60',
            'received_amount' => 'nullable|numeric|min:0',
            'paid_now' => 'nullable|numeric|min:0',
            'rx_verified' => 'boolean',
        ]);

        $user = $request->user();
        $branchId = CurrentBranch::id();

        $terminal = PosTerminal::where('id', $data['terminal_id'])
            ->where('branch_id', $branchId)->where('is_active', true)->first();
        abort_if(!$terminal, 422, 'POS terminal එක වැරදියි. POS page එක refresh කරලා terminal එක තෝරන්න.');

        // Customer
        $customer = null;
        if (!empty($data['customer_id'])) {
            $customer = Customer::where('id', $data['customer_id'])->where('is_active', true)->first();
            abort_if(!$customer, 422, 'Customer හොයාගන්න බැහැ (inactive වෙලා වෙන්න පුළුවන්).');
        }
        if ($data['payment_method'] === 'credit') {
            abort_if(!$customer, 422, 'Credit sale එකකට customer කෙනෙක් තෝරන්න ඕන.');
            abort_unless($user->can('customers.credit.sell'), 403, 'Credit sales දෙන්න ඔබට අවසර නැහැ.');
            abort_unless($customer->credit_allowed, 422, 'මේ customer ට credit දීලා නැහැ (Customers page එකෙන් Credit allowed කරන්න).');
        }

        // Verify කරපු prescription එකක් නම්
        $rx = null;
        if (!empty($data['prescription_id'])) {
            $rx = Prescription::where('id', $data['prescription_id'])->where('branch_id', $branchId)->first();
            abort_if(!$rx, 422, 'Prescription එක හොයාගන්න බැහැ.');
            abort_unless($rx->status === 'verified' && !$rx->sale_id, 422,
                'Prescription එක verify කරලා නැහැ, නැත්නම් දැනටමත් sale එකකට පාවිච්චි කරලා.');
        }

        $branchCode = Branch::find($branchId)->code;

        // හැම sale එකක්ම batches lock කරන්නේ එකම පිළිවෙළට (deadlock වළක්වන්න)
        $items = collect($data['items'])->sortBy('batch_id')->values()->all();

        $hasDiscount = collect($items)->contains(fn ($i) => (float) ($i['disc'] ?? 0) > 0)
            || (float) ($data['bill_discount_percent'] ?? 0) > 0;
        abort_if($hasDiscount && !$user->can('pos.sale.discount'), 403, 'Discount දෙන්න ඔබට අවසර නැහැ.');

        $sale = DB::transaction(function () use ($data, $items, $user, $branchId, $terminal, $branchCode, $rx, $customer) {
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

            abort_if($needsRx && empty($data['rx_verified']) && !$rx, 422,
                'Prescription medicines තියෙනවා. Prescription එක verify කරන්න, නැත්නම් පරීක්ෂා කළා කියලා tick කරන්න.');

            // 2) totals
            $gross = round(array_sum(array_column($lines, 'gross')), 2);
            $itemDisc = round(array_sum(array_column($lines, 'disc')), 2);
            $net = round($gross - $itemDisc, 2);
            $pct = (float) ($data['bill_discount_percent'] ?? 0);
            $billDisc = round($net * $pct / 100, 2);
            $total = round($net - $billDisc, 2);

            $method = $data['payment_method'];
            $credit = 0.0;

            if ($method === 'cash') {
                $received = round((float) ($data['received_amount'] ?? 0), 2);
                abort_if($received < $total, 422, 'Received amount එක total එකට වඩා අඩුයි.');
                $change = round($received - $total, 2);
            } elseif ($method === 'credit') {
                $paid = round((float) ($data['paid_now'] ?? $data['received_amount'] ?? 0), 2);
                abort_if($paid >= $total, 422, 'Paid amount එක total එකට සමානයි / වැඩියි. Credit නෙවෙයි, Cash තෝරන්න.');
                $credit = round($total - $paid, 2);
                $received = $paid;
                $change = 0;
            } else {
                $received = $total;
                $change = 0;
            }

            // 3) Bill අංකය: terminal එකේ counter එක lock කරලා ගන්නවා (gap නැහැ, conflict නැහැ)
            $t = PosTerminal::where('id', $terminal->id)->lockForUpdate()->first();
            $no = (int) $t->next_no;
            $t->update(['next_no' => $no + 1]);
            $invoice = sprintf('%s-%s-%06d', $branchCode, $t->code, $no);

            // 4) Credit limit check (customer row එක lock කරලා: එකවර credit bills වලින් limit එක ඉක්මවන්න බැහැ)
            if ($credit > 0) {
                $c = Customer::where('id', $customer->id)->lockForUpdate()->first();
                $limit = (float) $c->credit_limit;
                abort_if(
                    $limit > 0 && ((float) $c->balance + $credit) > $limit + 0.001,
                    422,
                    sprintf(
                        'Credit limit එක ඉක්මවනවා (limit Rs. %s, දැනට හිඟ Rs. %s, මේ bill එකේ credit Rs. %s).',
                        number_format($limit, 2), number_format((float) $c->balance, 2), number_format($credit, 2)
                    )
                );
            }

            // 5) save
            $sale = Sale::create([
                'invoice_no' => $invoice,
                'branch_id' => $branchId,
                'terminal_id' => $t->id,
                'customer_id' => $customer?->id,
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
                'credit_amount' => $credit,
                'rx_verified' => (bool) ($data['rx_verified'] ?? false) || (bool) $rx,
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

            // 6) Credit: customer ගේ හිඟයට එකතු කරනවා
            if ($credit > 0) {
                CustomerAccount::post(
                    $customer->id, 'sale_credit', $credit, $branchId, $user->id,
                    'sale', $sale->id, $invoice, null
                );
            }

            // 7) Prescription එක මේ sale එකට link
            if ($rx) {
                $linked = Prescription::where('id', $rx->id)->whereNull('sale_id')->where('status', 'verified')
                    ->update(['sale_id' => $sale->id]);
                abort_if(!$linked, 422, 'Prescription එක දැනටමත් වෙන sale එකකට පාවිච්චි කරලා.');
            }

            return $sale;
        }, 3);   // deadlock උනොත් 3 වතාවක් auto retry

        return response()->json($this->full($sale), 201);
    }

    // Void: stock එක ආපහු batch එකටම, credit එකත් ආපහු
    public function void(Request $request, Sale $sale)
    {
        $request->validate(['reason' => 'required|string|max:500']);
        abort_unless((int) $sale->branch_id === CurrentBranch::id(), 404);

        $userId = $request->user()->id;

        DB::transaction(function () use ($sale, $request, $userId) {
            $s = Sale::with('items')->lockForUpdate()->find($sale->id);
            abort_unless($s->status === 'completed', 422, 'මේ sale එක දැනටමත් void කරලා.');
            abort_if($s->items->contains(fn ($i) => $i->returned_qty > 0), 422,
                'Return කරපු items තියෙන sale එකක් void කරන්න බැහැ.');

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

            if ($s->customer_id && (float) $s->credit_amount > 0) {
                CustomerAccount::post(
                    $s->customer_id, 'sale_void', -(float) $s->credit_amount, $s->branch_id, $userId,
                    'sale', $s->id, $s->invoice_no, 'Void: ' . $request->input('reason')
                );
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

    // Return (කොටසක් හෝ ඔක්කොම): refund ගණන් කරන්නේ server එකේ
    public function returnItems(Request $request, Sale $sale)
    {
        $data = $request->validate([
            'items' => 'required|array|min:1',
            'items.*.sale_item_id' => 'required|integer|distinct',
            'items.*.qty' => 'required|integer|min:1',
            'reason' => 'required|string|max:500',
            'restock' => 'boolean',
            'refund_method' => 'required|in:cash,card,bank,other,account',
        ]);

        abort_unless((int) $sale->branch_id === CurrentBranch::id(), 404);

        $userId = $request->user()->id;
        $restock = $request->boolean('restock', true);
        $items = collect($data['items'])->sortBy('sale_item_id')->values()->all();

        $ret = DB::transaction(function () use ($sale, $items, $data, $userId, $restock) {
            $s = Sale::lockForUpdate()->find($sale->id);
            abort_unless($s->status === 'completed', 422, 'Void කරපු sale එකකට return කරන්න බැහැ.');
            abort_if($data['refund_method'] === 'account' && !$s->customer_id, 422,
                'මේ sale එකට customer කෙනෙක් නැහැ. Cash / Card / Bank refund එකක් තෝරන්න.');

            $pct = (float) $s->bill_discount_percent;

            $ret = SaleReturn::create([
                'return_no' => 'TMP-' . Str::random(12),
                'sale_id' => $s->id,
                'branch_id' => $s->branch_id,
                'user_id' => $userId,
                'refund_total' => 0,
                'refund_method' => $data['refund_method'],
                'reason' => $data['reason'],
                'restock' => $restock,
            ]);

            $total = 0;

            foreach ($items as $it) {
                $si = SaleItem::where('id', $it['sale_item_id'])->where('sale_id', $s->id)->lockForUpdate()->first();
                abort_if(!$si, 422, 'Sale item එකක් හොයාගන්න බැහැ.');

                $left = $si->qty - $si->returned_qty;
                abort_if($it['qty'] > $left, 422, "{$si->product_name}: return කරන්න පුළුවන් උපරිමය {$left} යි.");

                // item discount එක්ක, bill discount එකත් අඩු කරලා
                $refund = round(((float) $si->line_total / $si->qty) * $it['qty'] * (1 - $pct / 100), 2);
                $total += $refund;

                $si->increment('returned_qty', $it['qty']);

                SaleReturnItem::create([
                    'sale_return_id' => $ret->id,
                    'sale_item_id' => $si->id,
                    'batch_id' => $si->batch_id,
                    'product_name' => $si->product_name,
                    'strength' => $si->strength,
                    'qty' => $it['qty'],
                    'refund_amount' => $refund,
                ]);

                if ($restock) {
                    $batch = ProductBatch::lockForUpdate()->find($si->batch_id);
                    $batch->increment('qty_on_hand', $it['qty']);

                    StockMovement::create([
                        'product_id' => $si->product_id,
                        'batch_id' => $batch->id,
                        'branch_id' => $s->branch_id,
                        'type' => 'sale_return',
                        'qty' => $it['qty'],
                        'ref_type' => 'sale',
                        'ref_id' => $s->id,
                        'user_id' => $userId,
                    ]);
                }
            }

            $total = round($total, 2);
            $retNo = 'RET-' . str_pad($ret->id, 6, '0', STR_PAD_LEFT);
            $ret->update(['return_no' => $retNo, 'refund_total' => $total]);

            // Customer ගේ account එකට refund (හිඟය අඩු වෙනවා)
            if ($data['refund_method'] === 'account') {
                CustomerAccount::post(
                    $s->customer_id, 'sale_return', -$total, $s->branch_id, $userId,
                    'sale', $s->id, $retNo, 'Return of ' . $s->invoice_no
                );
            }

            return $ret;
        }, 3);

        return response()->json(
            $ret->fresh()->load(['items', 'sale:id,invoice_no', 'branch:id,name,address,phone', 'cashier:id,name']),
            201
        );
    }

    private function full(Sale $sale)
    {
        return $sale->fresh()->load([
            'items', 'branch:id,name,address,phone', 'cashier:id,name',
            'terminal:id,code,name', 'customer:id,code,name,phone',
        ]);
    }
}