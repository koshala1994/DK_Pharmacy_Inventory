<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Customer;
use App\Models\DistDispatchItem;
use App\Models\DistOrder;
use App\Models\Expense;
use App\Models\PayrollRun;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SaleReturn;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;

class AccountReportController extends Controller
{
    public function profitLoss(Request $request)
    {
        $from = $request->query('from') ?: now()->startOfMonth()->toDateString();
        $to = $request->query('to') ?: now()->toDateString();
        $all = $request->boolean('all');
        $b = CurrentBranch::id();

        $scope = fn ($q, string $col = 'branch_id') => $all ? $q : $q->where($col, $b);

        // ---- Revenue ----
        $salesQ = $scope(Sale::where('status', 'completed')->whereDate('created_at', '>=', $from)->whereDate('created_at', '<=', $to));
        $posSales = (float) (clone $salesQ)->sum('total');
        $discounts = (float) (clone $salesQ)->sum('item_discount_total') + (float) (clone $salesQ)->sum('bill_discount_amount');

        $returns = (float) $scope(SaleReturn::whereDate('created_at', '>=', $from)->whereDate('created_at', '<=', $to))->sum('refund_total');

        $distStatuses = ['dispatched', 'delivered'];
        $distSales = (float) $scope(DistOrder::whereIn('status', $distStatuses)
            ->whereDate('dispatched_at', '>=', $from)->whereDate('dispatched_at', '<=', $to))->sum('total');

        $revenue = $posSales - $returns + $distSales;

        // ---- COGS (batch cost එකෙන්) ----
        $posCogs = (float) $scope(
            SaleItem::join('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->where('sales.status', 'completed')
                ->whereDate('sales.created_at', '>=', $from)->whereDate('sales.created_at', '<=', $to),
            'sales.branch_id'
        )->selectRaw('coalesce(sum((sale_items.qty - sale_items.returned_qty) * sale_items.cost_price), 0) as c')->value('c');

        $distCogs = (float) $scope(
            DistDispatchItem::join('dist_orders', 'dist_orders.id', '=', 'dist_dispatch_items.dist_order_id')
                ->whereIn('dist_orders.status', $distStatuses)
                ->whereDate('dist_orders.dispatched_at', '>=', $from)->whereDate('dist_orders.dispatched_at', '<=', $to),
            'dist_orders.branch_id'
        )->selectRaw('coalesce(sum(dist_dispatch_items.qty * dist_dispatch_items.cost_price), 0) as c')->value('c');

        $cogs = $posCogs + $distCogs;
        $gross = $revenue - $cogs;

        // ---- Expenses ----
        $exp = $scope(Expense::whereDate('expense_date', '>=', $from)->whereDate('expense_date', '<=', $to), 'expenses.branch_id')
            ->join('expense_categories', 'expense_categories.id', '=', 'expenses.category_id')
            ->selectRaw('expense_categories.name as category, sum(expenses.amount) as total')
            ->groupBy('expense_categories.name')->orderByDesc('total')->get()
            ->map(fn ($r) => ['category' => $r->category, 'total' => round((float) $r->total, 2)]);
        $expenseTotal = (float) $exp->sum('total');

        // ---- Payroll (HR): finalize කරපු runs, මාසය range එකට අයිති ඒවා ----
        $runs = PayrollRun::whereIn('status', ['finalized', 'paid'])
            ->where('month', '>=', substr($from, 0, 7))->where('month', '<=', substr($to, 0, 7));
        if (!$all) $runs->where('branch_id', $b);
        $payGross = (float) (clone $runs)->sum('gross_total');
        $payEpf = (float) (clone $runs)->sum('epf_employer_total');
        $payEtf = (float) (clone $runs)->sum('etf_total');
        $payrollTotal = $payGross + $payEpf + $payEtf;

        // ---- Snapshot ----
        $payables = Purchase::whereIn('payment_status', ['unpaid', 'partial'])
            ->selectRaw('coalesce(sum(total - paid_amount), 0) as s')->value('s');
        $accounts = Account::visible($b)->where('is_active', true)->get(['type', 'balance']);

        $r = fn ($v) => round((float) $v, 2);

        return [
            'range' => ['from' => $from, 'to' => $to, 'all_locations' => $all],
            'revenue' => [
                'pos_sales' => $r($posSales), 'returns' => $r($returns), 'distribution' => $r($distSales),
                'total' => $r($revenue), 'discounts_given' => $r($discounts),
            ],
            'cogs' => ['pos' => $r($posCogs), 'distribution' => $r($distCogs), 'total' => $r($cogs)],
            'gross_profit' => $r($gross),
            'gross_margin' => $revenue > 0 ? round($gross / $revenue * 100, 1) : 0,
            'expenses' => ['items' => $exp, 'total' => $r($expenseTotal)],
            'payroll' => ['gross' => $r($payGross), 'employer_epf' => $r($payEpf), 'etf' => $r($payEtf), 'total' => $r($payrollTotal)],
            'net_profit' => $r($gross - $expenseTotal - $payrollTotal),
            'position' => [
                'receivables' => $r(Customer::where('balance', '>', 0)->sum('balance')),
                'payables' => $r($payables),
                'cash' => $r($accounts->where('type', 'cash')->sum('balance')),
                'bank' => $r($accounts->where('type', 'bank')->sum('balance')),
            ],
        ];
    }
}