<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Branch;
use App\Models\CustomerPayment;
use App\Models\DayEnd;
use App\Models\Sale;
use App\Models\SaleReturn;
use App\Services\Ledger;
use App\Support\CurrentBranch;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DayEndController extends Controller
{
    // Close කරන්න කලින් බලන්න: අන්තිම close එකේ ඉඳන් දැන් වෙනකම්
    public function preview()
    {
        $b = CurrentBranch::id();
        [$from, $to] = $this->period($b);

        $accounts = Account::visible($b)->where('is_active', true)->orderBy('type')->orderBy('name')
            ->get(['id', 'name', 'type', 'balance', 'branch_id']);

        return [
            'from' => $from->toDateTimeString(),
            'to' => $to->toDateTimeString(),
            'first_close' => !DayEnd::where('branch_id', $b)->exists(),
            'summary' => $this->summarize($b, $from, $to),
            'accounts' => $accounts,
        ];
    }

    public function close(Request $request)
    {
        $data = $request->validate([
            'cash_account_id' => 'required|integer',
            'bank_account_id' => 'nullable|integer',
            'counted_cash' => 'required|numeric|min:0|max:99999999',
            'expected_cash' => 'required|numeric',     // preview එකේ පෙන්නපු අගයන්
            'bank_net' => 'required|numeric',
            'notes' => 'nullable|string|max:255',
        ]);

        $b = CurrentBranch::id();
        $userId = $request->user()->id;

        $cash = Account::visible($b)->where('type', 'cash')->find($data['cash_account_id']);
        abort_if(!$cash, 422, 'Cash account එකක් තෝරන්න.');
        $bank = null;
        if (!empty($data['bank_account_id'])) {
            $bank = Account::visible($b)->where('type', 'bank')->find($data['bank_account_id']);
            abort_if(!$bank, 422, 'Bank account එක හොයාගන්න බැහැ.');
        }

        $close = DB::transaction(function () use ($data, $b, $userId, $cash, $bank) {
            // එකම location එකේ එකවර close දෙකක් වළක්වන්න
            Branch::where('id', $b)->lockForUpdate()->first();

            [$from, $to] = $this->period($b);
            $s = $this->summarize($b, $from, $to);

            abort_if(
                abs($s['expected_cash'] - (float) $data['expected_cash']) > 0.01 || abs($s['bank_net'] - (float) $data['bank_net']) > 0.01,
                422,
                'Preview එක බැලුවට පස්සේ sales / payments වෙනස් වෙලා. Page එක refresh කරලා ආයෙත් count කරන්න.'
            );
            abort_if(abs($s['bank_net']) > 0.004 && !$bank, 422, 'Card / Bank receipts post කරන්න Bank account එකක් තෝරන්න.');

            $date = now()->toDateString();
            $before = (float) Account::where('id', $cash->id)->value('balance');

            if (abs($s['expected_cash']) > 0.004) {
                $row = Ledger::post($cash->id, 'dayend_cash', $s['expected_cash'], $date, $b, $userId, 'day_end', null, null, 'Day end cash');
                $after = (float) $row->balance_after;
            } else {
                $after = $before;
            }

            $counted = round((float) $data['counted_cash'], 2);
            $variance = round($counted - $after, 2);
            abort_if(abs($variance) > 0.004 && !trim((string) ($data['notes'] ?? '')), 422,
                'Cash variance (Rs. ' . number_format($variance, 2) . ') එකක් තියෙනවා. හේතුව Notes එකේ ලියන්න.');

            if (abs($variance) > 0.004) {
                Ledger::post($cash->id, 'cash_variance', $variance, $date, $b, $userId, 'day_end', null, null, 'Cash over / short');
            }
            if (abs($s['bank_net']) > 0.004) {
                Ledger::post($bank->id, 'dayend_bank', $s['bank_net'], $date, $b, $userId, 'day_end', null, null, 'Day end card / bank receipts');
            }

            $d = DayEnd::create([
                'close_no' => 'TMP-' . substr(md5(uniqid('', true)), 0, 12),
                'branch_id' => $b,
                'closed_by' => $userId,
                'business_date' => $date,
                'period_from' => $from,
                'period_to' => $to,
                'cash_sales' => $s['cash_sales'], 'card_sales' => $s['card_sales'],
                'bank_sales' => $s['bank_sales'], 'other_sales' => $s['other_sales'], 'credit_sales' => $s['credit_sales'],
                'void_cash' => $s['void_cash'], 'void_other' => $s['void_other'],
                'cash_refunds' => $s['cash_refunds'], 'other_refunds' => $s['other_refunds'],
                'customer_cash' => $s['customer_cash'], 'customer_other' => $s['customer_other'],
                'expected_cash' => $s['expected_cash'], 'bank_net' => $s['bank_net'],
                'cash_balance_before' => $before,
                'counted_cash' => $counted, 'variance' => $variance,
                'cash_account_id' => $cash->id, 'bank_account_id' => $bank?->id,
                'notes' => $data['notes'] ?? null,
            ]);
            $d->update(['close_no' => 'DE-' . str_pad($d->id, 6, '0', STR_PAD_LEFT)]);

            return $d;
        }, 3);

        return response()->json($this->full($close), 201);
    }

    public function index()
    {
        return DayEnd::with(['closer:id,name', 'cashAccount:id,name'])
            ->where('branch_id', CurrentBranch::id())->orderByDesc('id')->paginate(15);
    }

    public function show(DayEnd $dayEnd)
    {
        abort_unless((int) $dayEnd->branch_id === CurrentBranch::id(), 404);
        return $this->full($dayEnd);
    }

    // ---------------------------------------------------------- helpers
    private function full(DayEnd $d)
    {
        return $d->fresh()->load(['branch:id,name', 'closer:id,name', 'cashAccount:id,name', 'bankAccount:id,name']);
    }

    // [from, to]: අන්තිම close එකේ ඉඳන් දැන් වෙනකම් (පළවෙනි close එක අද 00:00 ඉඳන්)
    private function period(int $b): array
    {
        $last = DayEnd::where('branch_id', $b)->orderByDesc('id')->first();
        $from = $last ? Carbon::parse($last->period_to) : now()->startOfDay();
        return [$from, now()];
    }

    private function summarize(int $b, Carbon $from, Carbon $to): array
    {
        // 1) POS sales (මේ කාලයේ හැදූ): cash / card / bank / other + credit (cash නෙවෙයි)
        $sales = Sale::where('branch_id', $b)->where('created_at', '>', $from)->where('created_at', '<=', $to)
            ->get(['payment_method', 'total', 'received_amount', 'credit_amount']);

        // 2) Void කරපු (මේ කාලයේ void කළ, ඕනෑම දවසක හදපු) sales: ආපහු දුන්නා
        $voids = Sale::where('branch_id', $b)->where('status', 'voided')
            ->where('voided_at', '>', $from)->where('voided_at', '<=', $to)
            ->get(['payment_method', 'total', 'received_amount']);

        $split = function ($rows) {
            $c = ['cash' => 0.0, 'card' => 0.0, 'bank' => 0.0, 'other' => 0.0, 'credit' => 0.0];
            foreach ($rows as $s) {
                $m = $s->payment_method;
                if ($m === 'cash') $c['cash'] += (float) $s->total;
                elseif ($m === 'credit') {
                    $c['cash'] += (float) $s->received_amount;          // paid now (cash)
                    $c['credit'] += (float) ($s->credit_amount ?? 0);
                } elseif (isset($c[$m])) $c[$m] += (float) $s->total;
            }
            return $c;
        };
        $sv = $split($sales);
        $vv = $split($voids);

        // 3) Returns (refund method අනුව)
        $returns = SaleReturn::where('branch_id', $b)->where('created_at', '>', $from)->where('created_at', '<=', $to)
            ->get(['refund_method', 'refund_total']);
        $cashRef = (float) $returns->where('refund_method', 'cash')->sum('refund_total');
        $otherRef = (float) $returns->whereIn('refund_method', ['card', 'bank', 'other'])->sum('refund_total');

        // 4) Customer payments (distribution collections ඇතුළුව)
        $pays = CustomerPayment::where('branch_id', $b)->where('created_at', '>', $from)->where('created_at', '<=', $to)
            ->get(['method', 'amount']);
        $custCash = (float) $pays->where('method', 'cash')->sum('amount');
        $custOther = (float) $pays->where('method', '!=', 'cash')->sum('amount');

        $voidOther = $vv['card'] + $vv['bank'] + $vv['other'];
        $expected = $sv['cash'] - $vv['cash'] - $cashRef + $custCash;
        $bankNet = ($sv['card'] + $sv['bank'] + $sv['other']) - $voidOther - $otherRef + $custOther;

        $r = fn ($v) => round($v, 2);

        return [
            'cash_sales' => $r($sv['cash']), 'card_sales' => $r($sv['card']),
            'bank_sales' => $r($sv['bank']), 'other_sales' => $r($sv['other']),
            'credit_sales' => $r($sv['credit']),
            'void_cash' => $r($vv['cash']), 'void_other' => $r($voidOther),
            'cash_refunds' => $r($cashRef), 'other_refunds' => $r($otherRef),
            'customer_cash' => $r($custCash), 'customer_other' => $r($custOther),
            'expected_cash' => $r($expected), 'bank_net' => $r($bankNet),
            'sales_count' => $sales->count(),
        ];
    }
}