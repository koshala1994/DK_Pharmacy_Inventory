<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductBatch;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InventoryController extends Controller
{
    public function batches(Request $request)
    {
        $today = now()->toDateString();
        $soon = now()->addDays(90)->toDateString();

        $q = ProductBatch::with('product:id,code,name,strength,dosage_form')
            ->where('branch_id', CurrentBranch::id());

        if (!$request->boolean('include_empty')) {
            $q->where('qty_on_hand', '>', 0);
        }

        if ($s = trim((string) $request->query('search', ''))) {
            $q->where(function ($w) use ($s) {
                $w->where('batch_no', 'like', "%$s%")
                  ->orWhereHas('product', function ($p) use ($s) {
                      $p->where('name', 'like', "%$s%")
                        ->orWhere('generic_name', 'like', "%$s%")
                        ->orWhere('code', 'like', "%$s%")
                        ->orWhere('barcode', 'like', "%$s%");
                  });
            });
        }

        match ($request->query('status')) {
            'expired' => $q->where('expiry_date', '<', $today),
            'soon' => $q->whereBetween('expiry_date', [$today, $soon]),
            'ok' => $q->where('expiry_date', '>', $soon),
            default => null,
        };

        return $q->orderBy('expiry_date')->orderBy('id')->paginate(20);
    }

    // Bin card: මේ location එකේ stock තියෙන / තිබුණු products
    public function binCardProducts(Request $request)
    {
        $branch = CurrentBranch::id();
        $s = trim((string) $request->query('q', ''));

        return Product::withTrashed()
            ->whereHas('batches', fn ($b) => $b->where('branch_id', $branch))
            ->when($s !== '', fn ($q) => $q->where(fn ($w) => $w
                ->where('name', 'like', "%$s%")
                ->orWhere('generic_name', 'like', "%$s%")
                ->orWhere('code', 'like', "%$s%")
                ->orWhere('barcode', 'like', "%$s%")))
            ->orderBy('name')->limit(10)
            ->get(['id', 'code', 'name', 'strength', 'dosage_form']);
    }

    // Bin card: product එකක (හෝ batch එකක) හැම stock චලනයක්ම running balance එක්ක
    public function binCard(Request $request)
    {
        $request->validate([
            'product_id' => 'required|integer|exists:products,id',
            'batch_id' => 'nullable|integer',
            'from' => 'nullable|date',
            'to' => 'nullable|date',
        ]);

        $branch = CurrentBranch::id();
        $pid = (int) $request->query('product_id');
        $batchId = $request->filled('batch_id') ? (int) $request->query('batch_id') : null;
        $from = $request->query('from') ?: null;
        $to = $request->query('to') ?: null;

        $product = Product::withTrashed()->find($pid, ['id', 'code', 'name', 'strength', 'dosage_form', 'unit']);

        $base = DB::table('stock_movements as m')
            ->where('m.branch_id', $branch)
            ->where('m.product_id', $pid)
            ->when($batchId, fn ($q) => $q->where('m.batch_id', $batchId));

        // from දිනයට කලින් balance එක
        $opening = $from ? (int) (clone $base)->whereDate('m.created_at', '<', $from)->sum('m.qty') : 0;

        $rows = (clone $base)
            ->join('product_batches as b', 'b.id', '=', 'm.batch_id')
            ->leftJoin('users as u', 'u.id', '=', 'm.user_id')
            ->when($from, fn ($q) => $q->whereDate('m.created_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('m.created_at', '<=', $to))
            ->orderBy('m.id')
            ->get(['m.id', 'm.type', 'm.qty', 'm.ref_type', 'm.ref_id', 'm.created_at',
                   'b.batch_no', 'b.expiry_date', 'u.name as user_name']);

        // document numbers
        $ids = fn ($type) => $rows->where('ref_type', $type)->pluck('ref_id')->unique()->values();

        $purchases = DB::table('purchases as p')
            ->leftJoin('suppliers as s', 's.id', '=', 'p.supplier_id')
            ->whereIn('p.id', $ids('purchase'))
            ->get(['p.id', 'p.grn_no', 's.name as supplier'])->keyBy('id');

        $sales = DB::table('sales')->whereIn('id', $ids('sale'))->get(['id', 'invoice_no'])->keyBy('id');

        $tgns = DB::table('transfer_notes as t')
            ->join('branches as f', 'f.id', '=', 't.from_branch_id')
            ->join('branches as d', 'd.id', '=', 't.to_branch_id')
            ->whereIn('t.id', $ids('tgn'))
            ->get(['t.id', 't.tgn_no', 'f.name as from_name', 'd.name as to_name'])->keyBy('id');

        $labels = [
            'purchase' => 'Purchase (GRN)', 'sale' => 'Sale', 'sale_void' => 'Sale void',
            'transfer_out' => 'Transfer out', 'transfer_in' => 'Transfer in',
            'transfer_return' => 'Transfer returned',
            'sale_return' => 'Sale return',
            'adjustment' => 'Stock adjustment',
            'distribution' => 'Distribution dispatch',
            'distribution_return' => 'Distribution return',
        ];

        $balance = $opening;
        $totalIn = 0;
        $totalOut = 0;

        $list = $rows->map(function ($m) use (&$balance, &$totalIn, &$totalOut, $labels, $purchases, $sales, $tgns) {
            $no = null;
            $party = null;

            if ($m->ref_type === 'purchase') {
                $p = $purchases[$m->ref_id] ?? null;
                $no = $p->grn_no ?? null;
                $party = !empty($p->supplier) ? 'from ' . $p->supplier : null;
            } elseif ($m->ref_type === 'sale') {
                $no = $sales[$m->ref_id]->invoice_no ?? null;
            } elseif ($m->ref_type === 'tgn') {
                $t = $tgns[$m->ref_id] ?? null;
                $no = $t->tgn_no ?? null;
                $party = $t ? ($m->type === 'transfer_in' ? 'from ' . $t->from_name : 'to ' . $t->to_name) : null;
            }

            $qty = (int) $m->qty;
            $balance += $qty;
            if ($qty > 0) $totalIn += $qty; else $totalOut += -$qty;

            return [
                'id' => $m->id,
                'created_at' => $m->created_at,
                'type' => $m->type,
                'label' => $labels[$m->type] ?? $m->type,
                'document_no' => $no,
                'party' => $party,
                'batch_no' => $m->batch_no,
                'expiry_date' => $m->expiry_date,
                'in' => $qty > 0 ? $qty : null,
                'out' => $qty < 0 ? -$qty : null,
                'balance' => $balance,
                'user' => $m->user_name,
            ];
        })->values();

        // ledger එකයි batch stock එකයි ගැලපෙනවද
        $ledgerTotal = (int) (clone $base)->sum('m.qty');
        $onHand = (int) ProductBatch::where('branch_id', $branch)->where('product_id', $pid)
            ->when($batchId, fn ($q) => $q->where('id', $batchId))->sum('qty_on_hand');

        return [
            'product' => $product,
            'batches' => ProductBatch::where('branch_id', $branch)->where('product_id', $pid)
                ->orderBy('expiry_date')->get(['id', 'batch_no', 'expiry_date', 'qty_on_hand']),
            'opening' => $opening,
            'rows' => $list,
            'total_in' => $totalIn,
            'total_out' => $totalOut,
            'closing' => $balance,
            'ledger_total' => $ledgerTotal,
            'on_hand' => $onHand,
            'reconciled' => $ledgerTotal === $onHand,
        ];
    }
}