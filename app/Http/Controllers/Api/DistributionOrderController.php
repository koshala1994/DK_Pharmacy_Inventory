<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerPayment;
use App\Models\DistDispatchItem;
use App\Models\DistOrder;
use App\Models\DistOrderItem;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockMovement;
use App\Services\CustomerAccount;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DistributionOrderController extends Controller
{
    public function index(Request $request)
    {
        $b = CurrentBranch::id();

        $apply = function ($q, bool $withStatus = true) use ($request, $b) {
            $q->where('branch_id', $b);
            if ($withStatus && $st = $request->query('status')) $q->where('status', $st);
            if ($request->filled('from')) $q->whereDate('created_at', '>=', $request->query('from'));
            if ($request->filled('to')) $q->whereDate('created_at', '<=', $request->query('to'));
            if ($request->filled('route_id')) $q->where('route_id', $request->query('route_id'));
            if ($request->filled('vehicle_id')) $q->where('vehicle_id', $request->query('vehicle_id'));
            if ($request->filled('customer_id')) $q->where('customer_id', $request->query('customer_id'));
            if ($s = trim((string) $request->query('search', ''))) {
                $q->where(function ($w) use ($s) {
                    $w->where('order_no', 'like', "%$s%")
                      ->orWhere('invoice_no', 'like', "%$s%")
                      ->orWhereHas('customer', fn ($c) => $c->where(
                          fn ($x) => $x->where('name', 'like', "%$s%")->orWhere('phone', 'like', "%$s%")
                      ));
                });
            }
        };

        $list = DistOrder::with([
            'customer:id,code,name,phone,address', 'route:id,name', 'vehicle:id,reg_no',
        ])->withCount('items');
        $apply($list);

        $sum = DistOrder::query();
        $apply($sum, false);
        $by = $sum->groupBy('status')->selectRaw('status, count(*) as c, sum(total) as t')->get()->keyBy('status');
        $summary = collect(['pending', 'dispatched', 'delivered', 'cancelled', 'returned'])
            ->mapWithKeys(fn ($s) => [$s => [
                'count' => (int) ($by[$s]->c ?? 0),
                'total' => (float) ($by[$s]->t ?? 0),
            ]]);

        $perPage = min(max((int) $request->query('per_page', 15), 1), 200);
        $page = $list->orderByDesc('id')->paginate($perPage);

        return response()->json($page->toArray() + ['summary' => $summary]);
    }

    public function show(DistOrder $distOrder)
    {
        $this->scope($distOrder);
        return $this->full($distOrder);
    }

    public function store(Request $request)
    {
        $o = $this->save($request, null);
        return response()->json($this->full($o), 201);
    }

    public function update(Request $request, DistOrder $distOrder)
    {
        $this->scope($distOrder);
        $o = $this->save($request, $distOrder);
        return $this->full($o);
    }

    // ---------------------------------------------------------- dispatch
    // Stock FEFO වලින් අඩු වෙනවා, invoice හැදෙනවා, customer ගේ ledger එකට debit වෙනවා
    public function dispatchOrder(Request $request, DistOrder $distOrder)
    {
        $this->scope($distOrder);

        $data = $request->validate([
            'route_id' => 'nullable|integer|exists:dist_routes,id',
            'vehicle_id' => 'nullable|integer|exists:dist_vehicles,id',
            'driver_name' => 'nullable|string|max:100',
            'delivery_date' => 'nullable|date',
        ]);

        $userId = $request->user()->id;

        DB::transaction(function () use ($distOrder, $data, $userId) {
            $o = DistOrder::with('items')->lockForUpdate()->find($distOrder->id);
            abort_unless($o->status === 'pending', 422, 'Pending order එකක් විතරයි dispatch කරන්න පුළුවන්.');

            $branch = (int) $o->branch_id;
            $today = now()->toDateString();

            foreach ($o->items->sortBy('product_id') as $item) {
                $need = (int) $item->qty;

                $batches = ProductBatch::where('product_id', $item->product_id)
                    ->where('branch_id', $branch)
                    ->where('qty_on_hand', '>', 0)
                    ->whereDate('expiry_date', '>=', $today)
                    ->orderBy('expiry_date')->orderBy('id')
                    ->lockForUpdate()->get();

                $avail = (int) $batches->sum('qty_on_hand');
                abort_if($avail < $need, 422, "{$item->product_name}: stock මදි (ඕන {$need}, තියෙන {$avail}).");

                foreach ($batches as $b) {
                    if ($need <= 0) break;
                    $take = min($need, (int) $b->qty_on_hand);

                    $b->decrement('qty_on_hand', $take);

                    DistDispatchItem::create([
                        'dist_order_id' => $o->id,
                        'dist_order_item_id' => $item->id,
                        'product_id' => $item->product_id,
                        'batch_id' => $b->id,
                        'product_name' => $item->product_name,
                        'strength' => $item->strength,
                        'batch_no' => $b->batch_no,
                        'expiry_date' => $b->expiry_date,
                        'qty' => $take,
                        'cost_price' => $b->cost_price ?? 0,
                    ]);

                    StockMovement::create([
                        'product_id' => $item->product_id,
                        'batch_id' => $b->id,
                        'branch_id' => $branch,
                        'type' => 'distribution',
                        'qty' => -$take,
                        'ref_type' => 'dist_order',
                        'ref_id' => $o->id,
                        'user_id' => $userId,
                    ]);

                    $need -= $take;
                }
            }

            // Credit order: limit check (customer row එක lock කරලා)
            if ($o->payment_type === 'credit') {
                $c = Customer::where('id', $o->customer_id)->lockForUpdate()->first();
                abort_unless($c->credit_allowed, 422, 'මේ customer ට credit දීලා නැහැ. Payment type එක Cash කරන්න.');
                $limit = (float) $c->credit_limit;
                abort_if(
                    $limit > 0 && ((float) $c->balance + (float) $o->total) > $limit + 0.001,
                    422,
                    sprintf(
                        'Credit limit එක ඉක්මවනවා (limit Rs. %s, දැනට හිඟ Rs. %s, මේ invoice එක Rs. %s).',
                        number_format($limit, 2), number_format((float) $c->balance, 2), number_format((float) $o->total, 2)
                    )
                );
            }

            $invoice = 'DIS-' . str_pad($o->id, 6, '0', STR_PAD_LEFT);

            CustomerAccount::post(
                $o->customer_id, 'dist_invoice', (float) $o->total, $branch, $userId,
                'dist_order', $o->id, $invoice, null
            );

            $o->update([
                'status' => 'dispatched',
                'invoice_no' => $invoice,
                'route_id' => $data['route_id'] ?? $o->route_id,
                'vehicle_id' => $data['vehicle_id'] ?? $o->vehicle_id,
                'driver_name' => $data['driver_name'] ?? $o->driver_name,
                'delivery_date' => $data['delivery_date'] ?? $o->delivery_date,
                'dispatched_at' => now(),
                'dispatched_by' => $userId,
            ]);
        }, 3);

        return $this->full($distOrder);
    }

    // ----------------------------------------------------------- deliver
    public function deliver(Request $request, DistOrder $distOrder)
    {
        $this->scope($distOrder);

        $data = $request->validate([
            'receiver_name' => 'required|string|max:100',
            'collected_amount' => 'nullable|numeric|min:0',
            'method' => 'nullable|in:cash,card,bank,other',
            'reference' => 'nullable|string|max:60',
        ]);

        $userId = $request->user()->id;
        $collected = round((float) ($data['collected_amount'] ?? 0), 2);

        DB::transaction(function () use ($distOrder, $data, $userId, $collected) {
            $o = DistOrder::lockForUpdate()->find($distOrder->id);
            abort_unless($o->status === 'dispatched', 422, 'Dispatch කරපු order එකක් විතරයි deliver කරන්න පුළුවන්.');
            abort_if($collected > (float) $o->total + 0.001, 422,
                'Collected amount එක invoice එකට වඩා වැඩියි. පරණ හිඟයක් නම් Customers → Receive payment පාවිච්චි කරන්න.');

            if ($collected > 0) {
                $p = CustomerPayment::create([
                    'receipt_no' => 'TMP-' . Str::random(10),
                    'customer_id' => $o->customer_id,
                    'branch_id' => $o->branch_id,
                    'user_id' => $userId,
                    'amount' => $collected,
                    'method' => $data['method'] ?? 'cash',
                    'reference' => $data['reference'] ?? null,
                    'notes' => 'Collected on delivery ' . $o->invoice_no,
                ]);
                $p->update(['receipt_no' => 'RCP-' . str_pad($p->id, 6, '0', STR_PAD_LEFT)]);

                CustomerAccount::post(
                    $o->customer_id, 'payment', -$collected, $o->branch_id, $userId,
                    'payment', $p->id, $p->receipt_no, 'Delivery ' . $o->invoice_no
                );
            }

            $o->update([
                'status' => 'delivered',
                'delivered_at' => now(),
                'delivered_by' => $userId,
                'receiver_name' => $data['receiver_name'],
                'collected_amount' => $collected,
            ]);
        }, 3);

        return $this->full($distOrder);
    }

    // Dispatch කරපු order එක deliver වෙන්න බැරි වුණොත්: stock ආපහු, customer ගේ debit reverse
    public function returnOrder(Request $request, DistOrder $distOrder)
    {
        $this->scope($distOrder);
        $data = $request->validate(['reason' => 'required|string|max:255']);
        $userId = $request->user()->id;

        DB::transaction(function () use ($distOrder, $data, $userId) {
            $o = DistOrder::with('dispatchItems')->lockForUpdate()->find($distOrder->id);
            abort_unless($o->status === 'dispatched', 422,
                'Dispatch කරපු (තාම deliver නොකළ) order එකක් විතරයි return කරන්න පුළුවන්.');

            foreach ($o->dispatchItems->sortBy('batch_id') as $di) {
                $b = ProductBatch::lockForUpdate()->find($di->batch_id);
                $b->increment('qty_on_hand', $di->qty);

                StockMovement::create([
                    'product_id' => $di->product_id,
                    'batch_id' => $b->id,
                    'branch_id' => $o->branch_id,
                    'type' => 'distribution_return',
                    'qty' => $di->qty,
                    'ref_type' => 'dist_order',
                    'ref_id' => $o->id,
                    'user_id' => $userId,
                ]);
            }

            CustomerAccount::post(
                $o->customer_id, 'dist_return', -(float) $o->total, $o->branch_id, $userId,
                'dist_order', $o->id, $o->invoice_no, 'Returned: ' . $data['reason']
            );

            $o->update(['status' => 'returned', 'cancel_reason' => $data['reason']]);
        }, 3);

        return $this->full($distOrder);
    }

    public function cancel(Request $request, DistOrder $distOrder)
    {
        $this->scope($distOrder);
        $data = $request->validate(['reason' => 'required|string|max:255']);

        DB::transaction(function () use ($distOrder, $data) {
            $o = DistOrder::lockForUpdate()->find($distOrder->id);
            abort_unless($o->status === 'pending', 422, 'Pending order එකක් විතරයි cancel කරන්න පුළුවන්.');
            $o->update(['status' => 'cancelled', 'cancel_reason' => $data['reason']]);
        });

        return $this->full($distOrder);
    }

    // ----------------------------------------------- order form helpers
    // Product search: මේ location එකේ stock + default price (FEFO batch එකේ selling price)
    public function products(Request $request)
    {
        $b = CurrentBranch::id();
        $today = now()->toDateString();
        $s = trim((string) $request->query('q', ''));

        $valid = fn () => ProductBatch::whereColumn('product_batches.product_id', 'products.id')
            ->where('product_batches.branch_id', $b)
            ->where('product_batches.qty_on_hand', '>', 0)
            ->whereDate('product_batches.expiry_date', '>=', $today);

        $q = Product::where('products.is_active', true)
            ->select('products.id', 'products.code', 'products.name', 'products.strength', 'products.dosage_form')
            ->selectSub($valid()->selectRaw('coalesce(sum(product_batches.qty_on_hand), 0)'), 'stock_qty')
            ->selectSub($valid()->select('product_batches.selling_price')->orderBy('product_batches.expiry_date')->limit(1), 'fefo_price')
            ->selectSub(
                ProductBatch::select('selling_price')->whereColumn('product_batches.product_id', 'products.id')->orderByDesc('id')->limit(1),
                'last_price'
            );

        if ($s !== '') {
            $q->where(function ($w) use ($s) {
                $w->where('products.name', 'like', "%$s%")
                  ->orWhere('products.generic_name', 'like', "%$s%")
                  ->orWhere('products.code', 'like', "%$s%")
                  ->orWhere('products.barcode', 'like', "%$s%");
            });
        }

        return $q->orderBy('products.name')->limit(20)->get()->map(fn ($p) => [
            'id' => $p->id,
            'code' => $p->code,
            'name' => $p->name,
            'strength' => $p->strength,
            'dosage_form' => $p->dosage_form,
            'stock_qty' => (int) $p->stock_qty,
            'price' => (float) ($p->fefo_price ?? $p->last_price ?? 0),
        ]);
    }

    public function customers(Request $request)
    {
        $s = trim((string) $request->query('q', ''));

        $q = Customer::where('is_active', true);
        if ($s !== '') {
            $q->where(function ($w) use ($s) {
                $w->where('name', 'like', "%$s%")->orWhere('phone', 'like', "%$s%")->orWhere('code', 'like', "%$s%");
            });
        }

        return $q->orderBy('name')->limit(10)
            ->get(['id', 'code', 'name', 'phone', 'address', 'balance', 'credit_allowed', 'credit_limit']);
    }

    // ---------------------------------------------------------- helpers
    private function save(Request $request, ?DistOrder $order): DistOrder
    {
        $data = $request->validate([
            'customer_id' => 'required|integer',
            'payment_type' => 'required|in:credit,cash',
            'route_id' => 'nullable|integer|exists:dist_routes,id',
            'vehicle_id' => 'nullable|integer|exists:dist_vehicles,id',
            'driver_name' => 'nullable|string|max:100',
            'delivery_date' => 'nullable|date',
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1|max:200',
            'items.*.product_id' => 'required|integer|distinct',
            'items.*.qty' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.disc_percent' => 'nullable|numeric|min:0|max:100',
        ]);

        $branch = CurrentBranch::id();
        $userId = $request->user()->id;

        $customer = Customer::where('id', $data['customer_id'])->where('is_active', true)->first();
        abort_if(!$customer, 422, 'Customer හොයාගන්න බැහැ (inactive වෙලා වෙන්න පුළුවන්).');
        abort_if(
            $data['payment_type'] === 'credit' && !$customer->credit_allowed,
            422,
            'මේ customer ට credit දීලා නැහැ. Payment type එක Cash කරන්න, නැත්නම් Customers page එකෙන් "Credit allowed" කරන්න.'
        );

        $ids = collect($data['items'])->pluck('product_id');
        $products = Product::whereIn('id', $ids)->where('is_active', true)->get()->keyBy('id');
        abort_if($products->count() !== $ids->count(), 422, 'Product එකක් active නැහැ. Order එක refresh කරන්න.');

        $lines = [];
        $sub = 0;
        $disc = 0;
        foreach ($data['items'] as $it) {
            $p = $products[$it['product_id']];
            $gross = round($it['qty'] * (float) $it['unit_price'], 2);
            $pct = (float) ($it['disc_percent'] ?? 0);
            $d = round($gross * $pct / 100, 2);

            $lines[] = [
                'product_id' => $p->id,
                'product_name' => $p->name,
                'strength' => $p->strength,
                'dosage_form' => $p->dosage_form,
                'qty' => (int) $it['qty'],
                'unit_price' => (float) $it['unit_price'],
                'disc_percent' => $pct,
                'line_total' => round($gross - $d, 2),
            ];
            $sub += $gross;
            $disc += $d;
        }
        $sub = round($sub, 2);
        $disc = round($disc, 2);

        $fields = [
            'customer_id' => $customer->id,
            'payment_type' => $data['payment_type'],
            'route_id' => $data['route_id'] ?? null,
            'vehicle_id' => $data['vehicle_id'] ?? null,
            'driver_name' => $data['driver_name'] ?? null,
            'delivery_date' => $data['delivery_date'] ?? null,
            'notes' => $data['notes'] ?? null,
            'subtotal' => $sub,
            'discount_total' => $disc,
            'total' => round($sub - $disc, 2),
        ];

        return DB::transaction(function () use ($order, $fields, $lines, $branch, $userId) {
            if ($order) {
                $o = DistOrder::lockForUpdate()->find($order->id);
                abort_unless($o->status === 'pending', 422, 'Pending order එකක් විතරයි edit කරන්න පුළුවන්.');
                $o->items()->delete();
                $o->update($fields);
            } else {
                $o = DistOrder::create($fields + [
                    'order_no' => 'TMP-' . Str::random(10),
                    'branch_id' => $branch,
                    'created_by' => $userId,
                    'status' => 'pending',
                ]);
                $o->update(['order_no' => 'DO-' . str_pad($o->id, 6, '0', STR_PAD_LEFT)]);
            }

            foreach ($lines as $l) {
                DistOrderItem::create($l + ['dist_order_id' => $o->id]);
            }

            return $o;
        }, 3);
    }

    private function scope(DistOrder $o): void
    {
        abort_unless((int) $o->branch_id === CurrentBranch::id(), 404);
    }

    private function full(DistOrder $o)
    {
        return $o->fresh()->load([
            'items', 'dispatchItems',
            'branch:id,name,address,phone',
            'customer:id,code,name,phone,address,balance,credit_allowed,credit_limit',
            'route:id,name', 'vehicle:id,reg_no,driver_name', 'creator:id,name',
        ]);
    }
}