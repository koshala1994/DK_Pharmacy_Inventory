<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StockOverviewController extends Controller
{
    // හැම active product එකක්ම, හැම active location එකකම qty එක්ක (stock නැති තැන 0)
    public function index(Request $request)
    {
        $here = CurrentBranch::id();
        $today = now()->toDateString();

        // මේ location එකේ qty (expire නොවුණු)
        $hereQty = ProductBatch::selectRaw('coalesce(sum(qty_on_hand), 0)')
            ->whereColumn('product_batches.product_id', 'products.id')
            ->where('product_batches.branch_id', $here)
            ->where('product_batches.qty_on_hand', '>', 0)
            ->whereDate('product_batches.expiry_date', '>=', $today);

        $q = Product::where('products.is_active', true)
            ->select('products.*')
            ->selectSub($hereQty, 'here_qty');

        if ($s = trim((string) $request->query('search', ''))) {
            $q->where(function ($w) use ($s) {
                $w->where('products.name', 'like', "%$s%")
                  ->orWhere('products.generic_name', 'like', "%$s%")
                  ->orWhere('products.code', 'like', "%$s%")
                  ->orWhere('products.barcode', 'like', "%$s%");
            });
        }

        match ($request->query('stock')) {
            'in' => $q->having('here_qty', '>', 0),
            'zero' => $q->having('here_qty', '=', 0),
            'low' => $q->where('products.reorder_level', '>', 0)
                ->having('here_qty', '<=', DB::raw('products.reorder_level')),
            default => null,
        };

        $page = $q->orderBy('products.name')->paginate(25);

        // මේ page එකේ products වල හැම location එකක qty
        $ids = $page->getCollection()->pluck('id');
        $by = ProductBatch::whereIn('product_id', $ids)
            ->where('qty_on_hand', '>', 0)
            ->whereDate('expiry_date', '>=', $today)
            ->groupBy('product_id', 'branch_id')
            ->selectRaw('product_id, branch_id, sum(qty_on_hand) as q')
            ->get()->groupBy('product_id');

        $locations = Branch::where('is_active', true)
            ->orderByRaw("type = 'warehouse' desc")->orderBy('name')
            ->get(['id', 'name', 'code', 'type']);

        $page->getCollection()->transform(function ($p) use ($by, $locations) {
            $rows = $by->get($p->id, collect())->keyBy('branch_id');
            $per = $locations->map(fn ($l) => [
                'id' => $l->id,
                'qty' => (int) ($rows->get($l->id)?->q ?? 0),
            ])->values();

            return [
                'id' => $p->id,
                'code' => $p->code,
                'name' => $p->name,
                'strength' => $p->strength,
                'dosage_form' => $p->dosage_form,
                'unit' => $p->unit,
                'reorder_level' => (int) $p->reorder_level,
                'here' => (int) $p->here_qty,
                'total' => (int) $per->sum('qty'),
                'locations' => $per,
            ];
        });

        return response()->json($page->toArray() + ['locations' => $locations, 'here_id' => $here]);
    }
}