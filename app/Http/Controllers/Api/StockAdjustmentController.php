<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Models\StockAdjustment;
use App\Models\StockAdjustmentItem;
use App\Models\StockMovement;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StockAdjustmentController extends Controller
{
    private const REASONS = ['count', 'damaged', 'expired', 'lost', 'found', 'sample', 'other'];

    public function index(Request $request)
    {
        $q = StockAdjustment::with('user:id,name')->withCount('items')
            ->where('branch_id', CurrentBranch::id());

        if ($r = $request->query('reason')) $q->where('reason', $r);
        if ($request->filled('from')) $q->whereDate('created_at', '>=', $request->query('from'));
        if ($request->filled('to')) $q->whereDate('created_at', '<=', $request->query('to'));

        return $q->orderByDesc('id')->paginate(15);
    }

    public function show(StockAdjustment $adjustment)
    {
        abort_unless((int) $adjustment->branch_id === CurrentBranch::id(), 404);
        return $adjustment->load(['items', 'branch:id,name,address,phone', 'user:id,name']);
    }

    // Adjustment form එකේ batch picker: මේ location එකේ batches (expired ඒවාත් ඇතුළුව)
    public function batches(Request $request)
    {
        $branch = CurrentBranch::id();
        $today = now()->toDateString();
        $scope = $request->query('scope', 'all');
        $s = trim((string) $request->query('q', ''));

        $q = ProductBatch::with(['product' => fn ($p) => $p->withTrashed()->select('id', 'code', 'name', 'strength', 'dosage_form')])
            ->where('branch_id', $branch);

        if ($scope === 'expired') {
            $q->where('qty_on_hand', '>', 0)->whereDate('expiry_date', '<', $today);
        } elseif ($scope === 'near') {
            $q->where('qty_on_hand', '>', 0)
              ->whereDate('expiry_date', '>=', $today)
              ->whereDate('expiry_date', '<=', now()->addDays(90)->toDateString());
        } elseif ($s === '') {
            $q->where('qty_on_hand', '>', 0);      // search කරද්දී qty 0 batches (ආපහු හොයාගත්ත stock) එකතු කරන්න පුළුවන්
        }

        if ($s !== '') {
            $q->whereHas('product', function ($p) use ($s) {
                $p->withTrashed()->where(function ($w) use ($s) {
                    $w->where('name', 'like', "%$s%")
                      ->orWhere('generic_name', 'like', "%$s%")
                      ->orWhere('code', 'like', "%$s%")
                      ->orWhere('barcode', 'like', "%$s%");
                });
            });
        }

        return $q->orderBy(Product::withTrashed()->select('name')->whereColumn('products.id', 'product_batches.product_id'))
            ->orderBy('expiry_date')->orderBy('id')
            ->limit(300)
            ->get(['id', 'product_id', 'batch_no', 'expiry_date', 'qty_on_hand', 'cost_price', 'selling_price'])
            ->filter(fn ($b) => $b->product)->values();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'reason' => ['required', Rule::in(self::REASONS)],
            'mode' => 'required|in:count,change',
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1|max:300',
            'items.*.batch_id' => 'required|integer|distinct',
            'items.*.value' => 'required|integer',                 // count: counted qty, change: +/- qty
            'items.*.expected_qty' => 'nullable|integer|min:0',    // count mode: form එක පෙන්නපු system qty
            'items.*.note' => 'nullable|string|max:150',
        ]);

        $branch = CurrentBranch::id();
        $userId = $request->user()->id;

        // හැම document එකක්ම batches lock කරන්නේ එකම පිළිවෙළට (deadlock වළක්වන්න)
        $items = collect($data['items'])->sortBy('batch_id')->values()->all();

        $adj = DB::transaction(function () use ($data, $items, $branch, $userId) {
            $adj = StockAdjustment::create([
                'adj_no' => 'TMP-' . Str::random(10),
                'branch_id' => $branch,
                'user_id' => $userId,
                'reason' => $data['reason'],
                'mode' => $data['mode'],
                'notes' => $data['notes'] ?? null,
                'value_impact' => 0,
            ]);

            $impact = 0;
            $changed = 0;

            foreach ($items as $it) {
                $b = ProductBatch::where('id', $it['batch_id'])->where('branch_id', $branch)->lockForUpdate()->first();
                abort_if(!$b, 422, 'Batch එකක් මේ location එකේ නැහැ. Page එක refresh කරන්න.');

                $p = Product::withTrashed()->find($b->product_id);
                $label = "{$p->name} (Batch {$b->batch_no})";
                $before = (int) $b->qty_on_hand;

                if ($data['mode'] === 'count') {
                    $after = (int) $it['value'];
                    abort_if($after < 0, 422, "{$label}: counted qty එක ඍණ වෙන්න බැහැ.");

                    // count කරන අතරේ system stock එක වෙනස් වුණාද?
                    if (isset($it['expected_qty']) && (int) $it['expected_qty'] !== $before) {
                        abort(422, "{$label}: system stock එක වෙනස් වෙලා ({$it['expected_qty']} → {$before}). Page එක refresh කරලා ආයෙත් count කරන්න.");
                    }
                } else {
                    $after = $before + (int) $it['value'];
                    abort_if($after < 0, 422, "{$label}: තියෙන stock එකට ({$before}) වඩා අඩු කරන්න බැහැ.");
                }

                $diff = $after - $before;
                if ($diff === 0) continue;

                $b->update(['qty_on_hand' => $after]);

                StockAdjustmentItem::create([
                    'stock_adjustment_id' => $adj->id,
                    'product_id' => $p->id,
                    'batch_id' => $b->id,
                    'product_name' => $p->name,
                    'strength' => $p->strength,
                    'batch_no' => $b->batch_no,
                    'expiry_date' => $b->expiry_date,
                    'qty_before' => $before,
                    'qty_after' => $after,
                    'qty_diff' => $diff,
                    'cost_price' => $b->cost_price ?? 0,
                    'note' => $it['note'] ?? null,
                ]);

                StockMovement::create([
                    'product_id' => $p->id,
                    'batch_id' => $b->id,
                    'branch_id' => $branch,
                    'type' => 'adjustment',
                    'qty' => $diff,                       // +/- : bin card එක reconcile වෙනවා
                    'ref_type' => 'adjustment',
                    'ref_id' => $adj->id,
                    'user_id' => $userId,
                ]);

                $impact += $diff * (float) ($b->cost_price ?? 0);
                $changed++;
            }

            abort_if($changed === 0, 422, 'වෙනස් කරන්න item එකක්වත් නැහැ (හැම qty එකක්ම දැනට තියෙන එකටම සමානයි).');

            $adj->update([
                'adj_no' => 'ADJ-' . str_pad($adj->id, 6, '0', STR_PAD_LEFT),
                'value_impact' => round($impact, 2),
            ]);

            return $adj;
        }, 3);

        return response()->json(
            $adj->fresh()->load(['items', 'branch:id,name,address,phone', 'user:id,name']),
            201
        );
    }
}