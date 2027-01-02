<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Attendance;
use App\Models\Employee;
use App\Models\PayrollLine;
use App\Models\PayrollRun;
use App\Models\StaffAdvance;
use App\Services\Ledger;
use App\Services\PayrollCalculator as Calc;
use App\Support\CurrentBranch;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PayrollController extends Controller
{
    public function index()
    {
        return PayrollRun::withCount('lines')->where('branch_id', CurrentBranch::id())
            ->orderByDesc('month')->paginate(15);
    }

    public function show(PayrollRun $payrollRun)
    {
        $this->scope($payrollRun);
        return $this->full($payrollRun);
    }

    // මාසයක payroll එක හදනවා (attendance, advances ගණන් කරලා)
    public function generate(Request $request)
    {
        $data = $request->validate(['month' => ['required', 'regex:/^\d{4}-(0[1-9]|1[0-2])$/']]);

        $b = CurrentBranch::id();
        $userId = $request->user()->id;
        $month = $data['month'];

        abort_if($month > now()->format('Y-m'), 422, 'අනාගත මාසයකට payroll හදන්න බැහැ.');
        abort_if(PayrollRun::where('branch_id', $b)->where('month', $month)->exists(), 422, "{$month} සඳහා payroll එකක් දැනටමත් තියෙනවා.");

        $start = Carbon::createFromFormat('Y-m-d', $month . '-01')->startOfDay();
        $end = $start->copy()->endOfMonth();

        $emps = Employee::where('branch_id', $b)
            ->where(fn ($q) => $q->whereNull('joined_on')->orWhere('joined_on', '<=', $end->toDateString()))
            ->where(fn ($q) => $q->whereNull('resigned_on')->orWhere('resigned_on', '>=', $start->toDateString()))
            ->where(fn ($q) => $q->where('is_active', true)->orWhereNotNull('resigned_on'))
            ->orderBy('name')->get();
        abort_if($emps->isEmpty(), 422, 'මේ මාසයට Staff කෙනෙක් නැහැ.');

        $att = Attendance::whereBetween('att_date', [$start->toDateString(), $end->toDateString()])
            ->whereIn('employee_id', $emps->pluck('id'))->get()->groupBy('employee_id');
        $advs = StaffAdvance::where('status', 'active')->where('balance', '>', 0)
            ->whereIn('employee_id', $emps->pluck('id'))->orderBy('id')->get()->groupBy('employee_id');

        $run = DB::transaction(function () use ($emps, $att, $advs, $b, $userId, $month) {
            $run = PayrollRun::create([
                'run_no' => 'TMP-' . Str::random(10), 'branch_id' => $b, 'month' => $month,
                'status' => 'draft', 'created_by' => $userId,
            ]);
            $run->update(['run_no' => 'PR-' . str_pad($run->id, 6, '0', STR_PAD_LEFT)]);

            foreach ($emps as $e) {
                $r = $att->get($e->id, collect());
                $noPay = $r->where('status', 'absent')->count() + $r->where('status', 'no_pay_leave')->count()
                    + 0.5 * $r->where('status', 'half_day')->count();

                $in = [
                    'basic' => (float) $e->basic_salary,
                    'allowance' => (float) $e->fixed_allowance,
                    'ot_rate' => Calc::otRate((float) $e->basic_salary, $e->ot_rate !== null ? (float) $e->ot_rate : null),
                    'ot_hours' => round((float) $r->sum('ot_hours'), 1),
                    'extra_allowance' => 0, 'no_pay_days' => $noPay, 'other_deductions' => 0,
                    'advance_deduction' => 0, 'epf_applicable' => $e->epf_applicable,
                ];

                // Advance installments: net ඍණ නොවෙන්න සීමා කරනවා
                $pre = Calc::amounts($in);
                $room = max(0, $pre['gross'] - $pre['epf_employee']);
                $list = $advs->get($e->id, collect());
                $want = $list->sum(fn ($a) => min((float) $a->installment, (float) $a->balance));
                $left = round(min($want, $room), 2);

                $details = [];
                foreach ($list as $a) {
                    if ($left <= 0.004) break;
                    $x = min($left, (float) $a->installment, (float) $a->balance);
                    if ($x > 0.004) {
                        $details[] = ['advance_id' => $a->id, 'adv_no' => $a->adv_no, 'amount' => round($x, 2)];
                        $left = round($left - $x, 2);
                    }
                }
                $in['advance_deduction'] = round(collect($details)->sum('amount'), 2);

                PayrollLine::create([
                    'payroll_run_id' => $run->id, 'employee_id' => $e->id,
                    'emp_code' => $e->code, 'emp_name' => $e->name, 'designation' => $e->designation, 'epf_no' => $e->epf_no,
                    'epf_applicable' => $e->epf_applicable,
                    'basic' => $in['basic'], 'allowance' => $in['allowance'], 'ot_rate' => $in['ot_rate'],
                    'ot_hours' => $in['ot_hours'], 'extra_allowance' => 0, 'no_pay_days' => $noPay,
                    'other_deductions' => 0, 'advance_deduction' => $in['advance_deduction'], 'advance_details' => $details,
                ] + Calc::amounts($in));
            }

            $this->recalc($run);
            return $run;
        }, 3);

        return response()->json($this->full($run), 201);
    }

    // Draft එකේ line එකක් edit: no-pay days, OT hours, extra allowance, other deductions
    public function updateLine(Request $request, PayrollRun $payrollRun, PayrollLine $payrollLine)
    {
        $this->scope($payrollRun);
        abort_unless((int) $payrollLine->payroll_run_id === (int) $payrollRun->id, 404);
        abort_unless($payrollRun->status === 'draft', 422, 'Draft payroll එකක් විතරයි edit කරන්න පුළුවන්.');

        $d = $request->validate([
            'no_pay_days' => 'required|numeric|min:0|max:31',
            'ot_hours' => 'required|numeric|min:0|max:500',
            'extra_allowance' => 'required|numeric|min:0|max:99999999',
            'other_deductions' => 'required|numeric|min:0|max:99999999',
            'notes' => 'nullable|string|max:255',
        ]);

        $l = $payrollLine;
        $a = Calc::amounts([
            'basic' => $l->basic, 'allowance' => $l->allowance, 'ot_rate' => $l->ot_rate,
            'ot_hours' => $d['ot_hours'], 'extra_allowance' => $d['extra_allowance'], 'no_pay_days' => $d['no_pay_days'],
            'other_deductions' => $d['other_deductions'], 'advance_deduction' => $l->advance_deduction,
            'epf_applicable' => $l->epf_applicable,
        ]);
        abort_if($a['net'] < 0, 422, 'Net pay එක ඍණ වෙනවා. Deductions අඩු කරන්න.');

        $l->update([
            'no_pay_days' => $d['no_pay_days'], 'ot_hours' => $d['ot_hours'],
            'extra_allowance' => $d['extra_allowance'], 'other_deductions' => $d['other_deductions'],
            'notes' => $d['notes'] ?? null,
        ] + $a);

        $this->recalc($payrollRun);
        return $this->full($payrollRun);
    }

    // Finalize: advance installments අඩු වෙනවා, ඊට පස්සේ edit කරන්න බැහැ
    public function finalize(Request $request, PayrollRun $payrollRun)
    {
        $this->scope($payrollRun);
        $userId = $request->user()->id;

        DB::transaction(function () use ($payrollRun, $userId) {
            $run = PayrollRun::with('lines')->lockForUpdate()->find($payrollRun->id);
            abort_unless($run->status === 'draft', 422, 'Draft payroll එකක් විතරයි finalize කරන්න පුළුවන්.');
            abort_if($run->lines->contains(fn ($l) => (float) $l->net < 0), 422, 'Net pay ඍණ line එකක් තියෙනවා.');

            foreach ($run->lines->sortBy('employee_id') as $l) {
                foreach (($l->advance_details ?? []) as $d) {
                    $a = StaffAdvance::lockForUpdate()->find($d['advance_id']);
                    if (!$a) continue;
                    abort_if((float) $a->balance + 0.004 < (float) $d['amount'], 422,
                        "{$a->adv_no}: balance එක මදියි. Payroll එක delete කරලා ආයෙත් generate කරන්න.");

                    $nb = round((float) $a->balance - (float) $d['amount'], 2);
                    $a->update(['balance' => $nb, 'status' => $nb <= 0.004 ? 'cleared' : 'active']);
                }
            }

            $run->update(['status' => 'finalized', 'finalized_at' => now(), 'finalized_by' => $userId]);
        }, 3);

        return $this->full($payrollRun);
    }

    // Net salaries account එකෙන් අඩු වෙනවා
    public function pay(Request $request, PayrollRun $payrollRun)
    {
        $this->scope($payrollRun);
        $data = $request->validate(['account_id' => 'required|integer', 'pay_date' => 'required|date|before_or_equal:today']);

        $b = CurrentBranch::id();
        $userId = $request->user()->id;
        $acc = Account::visible($b)->find($data['account_id']);
        abort_if(!$acc, 422, 'Account එක හොයාගන්න බැහැ.');

        DB::transaction(function () use ($payrollRun, $data, $b, $userId, $acc) {
            $run = PayrollRun::lockForUpdate()->find($payrollRun->id);
            abort_unless($run->status === 'finalized', 422, 'Finalize කරපු payroll එකක් විතරයි pay කරන්න පුළුවන්.');
            abort_if((float) $run->net_total <= 0, 422, 'ගෙවන්න net salary නැහැ.');

            Ledger::post(
                $acc->id, 'payroll', -(float) $run->net_total, $data['pay_date'], $b, $userId,
                'payroll', $run->id, $run->run_no, "Salaries {$run->month}"
            );
            $run->update([
                'status' => 'paid', 'paid_at' => now(), 'paid_by' => $userId,
                'pay_account_id' => $acc->id, 'pay_date' => $data['pay_date'],
            ]);
        }, 3);

        return $this->full($payrollRun);
    }

    // EPF (8% + 12%) + ETF (3%) බැංකුවට / EPF department එකට ගෙවපු
    public function remit(Request $request, PayrollRun $payrollRun)
    {
        $this->scope($payrollRun);
        $data = $request->validate(['account_id' => 'required|integer', 'remit_date' => 'required|date|before_or_equal:today']);

        $b = CurrentBranch::id();
        $userId = $request->user()->id;
        $acc = Account::visible($b)->find($data['account_id']);
        abort_if(!$acc, 422, 'Account එක හොයාගන්න බැහැ.');

        DB::transaction(function () use ($payrollRun, $data, $b, $userId, $acc) {
            $run = PayrollRun::lockForUpdate()->find($payrollRun->id);
            abort_unless(in_array($run->status, ['finalized', 'paid'], true), 422, 'මුලින් payroll එක finalize කරන්න.');
            abort_if($run->remitted_at, 422, 'මේ payroll එකේ EPF/ETF දැනටමත් remit කරලා.');

            $amount = round((float) $run->epf_employee_total + (float) $run->epf_employer_total + (float) $run->etf_total, 2);
            abort_if($amount <= 0, 422, 'Remit කරන්න EPF / ETF නැහැ.');

            Ledger::post(
                $acc->id, 'epf_etf', -$amount, $data['remit_date'], $b, $userId,
                'payroll', $run->id, $run->run_no, "EPF / ETF {$run->month}"
            );
            $run->update(['remitted_at' => now(), 'remit_account_id' => $acc->id, 'remit_amount' => $amount]);
        }, 3);

        return $this->full($payrollRun);
    }

    public function destroy(PayrollRun $payrollRun)
    {
        $this->scope($payrollRun);
        abort_unless($payrollRun->status === 'draft', 422, 'Draft payroll එකක් විතරයි delete කරන්න පුළුවන්.');
        $payrollRun->delete();      // lines cascade
        return response()->json(['ok' => true]);
    }

    // ---------------------------------------------------------- helpers
    private function recalc(PayrollRun $run): void
    {
        $l = PayrollLine::where('payroll_run_id', $run->id)->get();
        $run->update([
            'gross_total' => round($l->sum('gross'), 2),
            'epf_employee_total' => round($l->sum('epf_employee'), 2),
            'epf_employer_total' => round($l->sum('epf_employer'), 2),
            'etf_total' => round($l->sum('etf'), 2),
            'advance_total' => round($l->sum('advance_deduction'), 2),
            'other_deductions_total' => round($l->sum('other_deductions'), 2),
            'net_total' => round($l->sum('net'), 2),
        ]);
    }

    private function scope(PayrollRun $run): void
    {
        abort_unless((int) $run->branch_id === CurrentBranch::id(), 404);
    }

    private function full(PayrollRun $run)
    {
        return $run->fresh()->load([
            'lines' => fn ($q) => $q->orderBy('emp_name'),
            'branch:id,name', 'payAccount:id,name', 'remitAccount:id,name',
        ]);
    }
}