<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Purchase;
use App\Models\ProductBatch;
use App\Models\PurchaseItem;
use App\Models\StockMovement;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Models\Branch;

class PurchaseController extends Controller
{
    public function index()
    {
        return Purchase::with('supplier:id,name')
            ->withCount('items')
            ->where('branch_id', CurrentBranch::id())
            ->orderByDesc('purchase_date')->orderByDesc('id')
            ->paginate(15);
    }

    public function show(Purchase $purchase)
    {
        abort_unless($purchase->branch_id === CurrentBranch::id(), 404);
        return $purchase->load([
            'supplier:id,name,phone,bank_name,bank_branch,account_name,account_no',
            'items.product:id,code,name,strength,dosage_form',
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'supplier_id' => 'required_if:payment_type,credit|nullable|exists:suppliers,id',
            'invoice_no' => 'nullable|string|max:60',
            'purchase_date' => 'required|date',
            'payment_type' => 'required|in:cash,credit',
            'credit_period_days' => 'required_if:payment_type,credit|nullable|integer|min:1|max:365',
            'notes' => 'nullable|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.batch_no' => 'required|string|max:50',
            'items.*.expiry_date' => 'required|date|after:today',
            'items.*.qty' => 'required|integer|min:1',
            'items.*.cost_price' => 'required|numeric|min:0',
            'items.*.selling_price' => 'required|numeric|min:0',
        ]);

        $branchId = CurrentBranch::id();
        abort_unless( Branch::find($branchId)?->type === 'warehouse', 422, 'Stock එකතු කරන්න පුළුවන් Warehouse එකකට විතරයි. Branch location වලට TGN එකෙන් stock ලැබෙනවා.');
        $userId = $request->user()->id;
        $isCredit = $data['payment_type'] === 'credit';

        $purchase = DB::transaction(function () use ($data, $branchId, $userId, $isCredit) {
            $purchase = Purchase::create([
                'grn_no' => 'TMP-' . Str::random(12),
                'branch_id' => $branchId,
                'supplier_id' => $data['supplier_id'] ?? null,
                'invoice_no' => $data['invoice_no'] ?? null,
                'purchase_date' => $data['purchase_date'],
                'notes' => $data['notes'] ?? null,
                'created_by' => $userId,
            ]);

            $total = 0;

            foreach ($data['items'] as $it) {
                // batch no + expiry + cost + selling price හතරම සමාන නම් ඒ batch එකටම qty එකතු වෙනවා,
                // එකක් වත් වෙනස් නම් අලුත් batch row එකක් (වෙනම මිල)
                $key = [
                    'product_id' => $it['product_id'],
                    'branch_id' => $branchId,
                    'batch_no' => $it['batch_no'],
                    'expiry_date' => $it['expiry_date'],
                    'cost_price' => $it['cost_price'],
                    'selling_price' => $it['selling_price'],
                ];

                $batch = ProductBatch::where($key)->lockForUpdate()->first();
                if ($batch) {
                    $batch->increment('qty_on_hand', $it['qty']);
                } else {
                    $batch = ProductBatch::create($key + ['qty_on_hand' => $it['qty']]);
                }

                $line = round($it['qty'] * $it['cost_price'], 2);
                $total += $line;

                PurchaseItem::create([
                    'purchase_id' => $purchase->id,
                    'product_id' => $it['product_id'],
                    'batch_id' => $batch->id,
                    'batch_no' => $it['batch_no'],
                    'expiry_date' => $it['expiry_date'],
                    'qty' => $it['qty'],
                    'cost_price' => $it['cost_price'],
                    'selling_price' => $it['selling_price'],
                    'line_total' => $line,
                ]);

                StockMovement::create([
                    'product_id' => $it['product_id'],
                    'batch_id' => $batch->id,
                    'branch_id' => $branchId,
                    'type' => 'purchase',
                    'qty' => $it['qty'],
                    'ref_type' => 'purchase',
                    'ref_id' => $purchase->id,
                    'user_id' => $userId,
                ]);
            }

            $purchase->update([
                'grn_no' => 'GRN-' . str_pad($purchase->id, 6, '0', STR_PAD_LEFT),
                'total' => $total,
                'payment_type' => $data['payment_type'],
                'credit_period_days' => $isCredit ? (int) $data['credit_period_days'] : null,
                'due_date' => $isCredit
                    ? Carbon::parse($data['purchase_date'])->addDays((int) $data['credit_period_days'])->toDateString()
                    : null,
                'paid_amount' => $isCredit ? 0 : $total,
                'payment_status' => $isCredit ? 'unpaid' : 'paid',
            ]);

            return $purchase;
        });

        return response()->json($purchase->load('supplier:id,name'), 201);
    }
}