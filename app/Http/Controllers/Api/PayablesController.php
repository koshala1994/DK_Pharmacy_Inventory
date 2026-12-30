<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Branch;
use App\Models\Purchase;
use App\Models\Supplier;
use App\Models\SupplierPayment;
use App\Models\SupplierPaymentItem;
use App\Services\Ledger;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PayablesController extends Controller
{
    private const COLS = ['id', 'grn_no', 'branch_id', 'supplier_id', 'invoice_no', 'purchase_date', 'total', 'paid_amount', 'due_date', 'payment_status'];

    // Supplier වල ගෙවන්න තියෙන ගාණ + aging
    public function index()
    {
        $today = now()->toDateString();

        $rows = Purchase::with('supplier:id,name,phone')
            ->whereIn('payment_status', ['unpaid', 'partial'])->whereNotNull('supplier_id')
            ->get(self::COLS);

        $list = $rows->groupBy('supplier_id')->map(function ($g) use ($today) {
            $b = ['not_due' => 0.0, 'd1_30' => 0.0, 'd31_60' => 0.0, 'd61_plus' => 0.0];
            $out = 0.0;
            $nextDue = null;

            foreach ($g as $p) {
                $bal = round((float) $p->total - (float) $p->paid_amount, 2);
                $out += $bal;
                $days = $this->overdueDays($p->due_date, $today);

                if ($days <= 0) $b['not_due'] += $bal;
                elseif ($days <= 30) $b['d1_30'] += $bal;
                elseif ($days <= 60) $b['d31_60'] += $bal;
                else $b['d61_plus'] += $bal;

                if ($p->due_date && ($nextDue === null || $p->due_date < $nextDue)) $nextDue = $p->due_date;
            }

            $first = $g->first();
            return [
                'supplier_id' => $first->supplier_id,
                'name' => $first->supplier?->name ?? '-',
                'phone' => $first->supplier?->phone,
                'grn_count' => $g->count(),
                'outstanding' => round($out, 2),
                'overdue' => round($b['d1_30'] + $b['d31_60'] + $b['d61_plus'], 2),
                'buckets' => array_map(fn ($v) => round($v, 2), $b),
                'next_due' => $nextDue,
            ];
        })->sortByDesc('outstanding')->values();

        return [
            'suppliers' => $list,
            'totals' => [
                'outstanding' => round($list->sum('outstanding'), 2),
                'overdue' => round($list->sum('overdue'), 2),
            ],
        ];
    }

    // එක supplier කෙනෙක්: ගෙවන්න තියෙන GRNs + අන්තිම ගෙවීම්
    public function supplier(Supplier $supplier)
    {
        $today = now()->toDateString();
        $branches = Branch::pluck('name', 'id');

        $grns = Purchase::where('supplier_id', $supplier->id)->whereIn('payment_status', ['unpaid', 'partial'])
            ->orderBy('due_date')->orderBy('id')->get(self::COLS)
            ->map(fn ($p) => [
                'id' => $p->id,
                'grn_no' => $p->grn_no,
                'invoice_no' => $p->invoice_no,
                'location' => $branches[$p->branch_id] ?? '-',
                'purchase_date' => $p->purchase_date,
                'due_date' => $p->due_date,
                'total' => (float) $p->total,
                'paid' => (float) $p->paid_amount,
                'balance' => round((float) $p->total - (float) $p->paid_amount, 2),
                'overdue_days' => max(0, $this->overdueDays($p->due_date, $today)),
            ]);

        $payments = SupplierPayment::with('account:id,name')->where('supplier_id', $supplier->id)
            ->orderByDesc('id')->limit(30)->get(['id', 'payment_no', 'account_id', 'amount', 'method', 'reference', 'paid_date']);

        return [
            'supplier' => $supplier->only(['id', 'name', 'phone', 'bank_name', 'bank_branch', 'account_name', 'account_no', 'payment_type', 'credit_period_days']),
            'grns' => $grns,
            'outstanding' => round($grns->sum('balance'), 2),
            'payments' => $payments,
        ];
    }

    // Supplier ට ගෙවීමක්: GRNs වලට allocate වෙනවා, account එකෙන් අඩු වෙනවා
    public function pay(Request $request)
    {
        $data = $request->validate([
            'supplier_id' => 'required|integer|exists:suppliers,id',
            'account_id' => 'required|integer',
            'amount' => 'required|numeric|min:0.01|max:99999999',
            'method' => 'required|in:cash,bank,cheque,other',
            'reference' => 'nullable|string|max:60',
            'notes' => 'nullable|string|max:255',
            'paid_date' => 'nullable|date|before_or_equal:today',
            'allocations' => 'nullable|array',
            'allocations.*.purchase_id' => 'required_with:allocations|integer',
            'allocations.*.amount' => 'required_with:allocations|numeric|min:0.01',
        ]);

        $branch = CurrentBranch::id();
        $userId = $request->user()->id;
        $amount = round((float) $data['amount'], 2);

        $acc = Account::visible($branch)->find($data['account_id']);
        abort_if(!$acc, 422, 'Account එක හොයාගන්න බැහැ.');
        abort_if($data['method'] === 'cash' && $acc->type !== 'cash', 422, 'Cash ගෙවීමකට Cash account එකක් තෝරන්න.');
        abort_if(in_array($data['method'], ['bank', 'cheque'], true) && $acc->type !== 'bank', 422, 'Bank / Cheque ගෙවීමකට Bank account එකක් තෝරන්න.');

        $payment = DB::transaction(function () use ($data, $branch, $userId, $amount, $acc) {
            $purchases = Purchase::where('supplier_id', $data['supplier_id'])
                ->whereIn('payment_status', ['unpaid', 'partial'])
                ->orderBy('due_date')->orderBy('id')->lockForUpdate()->get();

            $bal = fn ($p) => round((float) $p->total - (float) $p->paid_amount, 2);
            $totalOut = round($purchases->sum($bal), 2);
            abort_if($amount > $totalOut + 0.001, 422, 'Supplier ට ගෙවන්න තියෙන ඉතිරිය Rs. ' . number_format($totalOut, 2) . ' යි. ඊට වඩා ගෙවන්න බැහැ.');

            // allocation: තෝරපු GRNs, නැත්නම් පරණම (due date) එකෙන් පටන් අරන්
            $alloc = [];
            if (!empty($data['allocations'])) {
                $sum = 0;
                foreach ($data['allocations'] as $a) {
                    $p = $purchases->firstWhere('id', (int) $a['purchase_id']);
                    abort_if(!$p, 422, 'GRN එකක් මේ supplier ට අයිති නැහැ, නැත්නම් දැනටමත් ගෙවලා.');
                    $x = round((float) $a['amount'], 2);
                    abort_if($x > $bal($p) + 0.001, 422, "{$p->grn_no}: ගෙවන්න තියෙන්නේ Rs. " . number_format($bal($p), 2) . ' යි.');
                    $alloc[$p->id] = ($alloc[$p->id] ?? 0) + $x;
                    $sum += $x;
                }
                abort_if(abs($sum - $amount) > 0.01, 422, 'Allocate කරපු GRN මුදල් වල එකතුව, ගෙවන amount එකට සමාන වෙන්න ඕන.');
            } else {
                $left = $amount;
                foreach ($purchases as $p) {
                    if ($left <= 0.004) break;
                    $x = min($left, $bal($p));
                    if ($x > 0) { $alloc[$p->id] = round($x, 2); $left = round($left - $x, 2); }
                }
            }

            $pay = SupplierPayment::create([
                'payment_no' => 'TMP-' . substr(md5(uniqid('', true)), 0, 12),
                'supplier_id' => $data['supplier_id'],
                'account_id' => $acc->id,
                'branch_id' => $branch,
                'user_id' => $userId,
                'amount' => $amount,
                'method' => $data['method'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
                'paid_date' => $data['paid_date'] ?? now()->toDateString(),
            ]);
            $pay->update(['payment_no' => 'SPY-' . str_pad($pay->id, 6, '0', STR_PAD_LEFT)]);

            foreach ($alloc as $pid => $x) {
                $p = $purchases->firstWhere('id', $pid);
                $newPaid = round((float) $p->paid_amount + $x, 2);
                $p->update([
                    'paid_amount' => $newPaid,
                    'payment_status' => round((float) $p->total - $newPaid, 2) <= 0.004 ? 'paid' : 'partial',
                ]);
                SupplierPaymentItem::create(['supplier_payment_id' => $pay->id, 'purchase_id' => $pid, 'amount' => $x]);
            }

            Ledger::post(
                $acc->id, 'supplier_payment', -$amount, $pay->paid_date->toDateString(), $branch, $userId,
                'supplier_payment', $pay->id, $pay->payment_no, $data['notes'] ?? null
            );

            return $pay;
        }, 3);

        // voucher එකට
        $payment->load(['supplier:id,name', 'account:id,name', 'branch:id,name', 'user:id,name']);
        $items = SupplierPaymentItem::where('supplier_payment_id', $payment->id)->get();
        $grns = Purchase::whereIn('id', $items->pluck('purchase_id'))->get(['id', 'grn_no', 'invoice_no'])->keyBy('id');

        $left = Purchase::where('supplier_id', $payment->supplier_id)->whereIn('payment_status', ['unpaid', 'partial'])
            ->get(['total', 'paid_amount'])->sum(fn ($p) => (float) $p->total - (float) $p->paid_amount);

        return response()->json([
            'id' => $payment->id,
            'payment_no' => $payment->payment_no,
            'amount' => (float) $payment->amount,
            'method' => $payment->method,
            'reference' => $payment->reference,
            'notes' => $payment->notes,
            'paid_date' => $payment->paid_date->toDateString(),
            'supplier' => $payment->supplier,
            'account' => $payment->account,
            'branch' => $payment->branch,
            'user' => $payment->user,
            'items' => $items->map(fn ($i) => [
                'grn_no' => $grns[$i->purchase_id]->grn_no ?? '-',
                'invoice_no' => $grns[$i->purchase_id]->invoice_no ?? null,
                'amount' => (float) $i->amount,
            ])->values(),
            'outstanding_after' => round($left, 2),
        ], 201);
    }

    private function overdueDays(?string $due, string $today): int
    {
        if (!$due || $due >= $today) return 0;
        return (int) floor((strtotime($today) - strtotime($due)) / 86400);
    }
}