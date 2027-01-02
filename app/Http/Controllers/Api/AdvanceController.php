<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Employee;
use App\Models\StaffAdvance;
use App\Services\Ledger;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdvanceController extends Controller
{
    public function index(Request $request)
    {
        $q = StaffAdvance::with('employee:id,code,name')->where('branch_id', CurrentBranch::id());
        if ($s = $request->query('status')) $q->where('status', $s);
        if ($request->filled('employee_id')) $q->where('employee_id', $request->query('employee_id'));

        return $q->orderByDesc('id')->paginate(20);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'employee_id' => 'required|integer',
            'amount' => 'required|numeric|min:1|max:99999999',
            'installment' => 'required|numeric|min:1|max:99999999',
            'account_id' => 'required|integer',
            'issued_on' => 'required|date|before_or_equal:today',
            'notes' => 'nullable|string|max:255',
        ]);

        $b = CurrentBranch::id();
        $userId = $request->user()->id;
        $amount = round((float) $data['amount'], 2);
        $inst = round((float) $data['installment'], 2);

        $emp = Employee::where('branch_id', $b)->where('is_active', true)->find($data['employee_id']);
        abort_if(!$emp, 422, 'Employee කෙනෙක් හොයාගන්න බැහැ (inactive වෙන්න පුළුවන්).');
        abort_if($inst > $amount, 422, 'Installment එක advance ගාණට වඩා වැඩි වෙන්න බැහැ.');

        $acc = Account::visible($b)->find($data['account_id']);
        abort_if(!$acc, 422, 'Account එක හොයාගන්න බැහැ.');

        $adv = DB::transaction(function () use ($data, $b, $userId, $amount, $inst, $emp) {
            $a = StaffAdvance::create([
                'adv_no' => 'TMP-' . Str::random(10),
                'employee_id' => $emp->id, 'branch_id' => $b,
                'amount' => $amount, 'installment' => $inst, 'balance' => $amount,
                'issued_on' => $data['issued_on'], 'account_id' => $data['account_id'],
                'user_id' => $userId, 'notes' => $data['notes'] ?? null, 'status' => 'active',
            ]);
            $a->update(['adv_no' => 'ADV-' . str_pad($a->id, 6, '0', STR_PAD_LEFT)]);

            Ledger::post(
                $a->account_id, 'staff_advance', -$amount, $data['issued_on'], $b, $userId,
                'staff_advance', $a->id, $a->adv_no, "Advance: {$emp->name}"
            );

            return $a;
        }, 3);

        return response()->json($adv->fresh()->load('employee:id,code,name'), 201);
    }

    // තාම කිසිම installment එකක් කපලා නැත්නම් cancel කරන්න පුළුවන් (ගාණ account එකට ආපහු)
    public function cancel(Request $request, StaffAdvance $staffAdvance)
    {
        abort_unless((int) $staffAdvance->branch_id === CurrentBranch::id(), 404);

        DB::transaction(function () use ($staffAdvance, $request) {
            $a = StaffAdvance::lockForUpdate()->find($staffAdvance->id);
            abort_unless($a->status === 'active', 422, 'Active advance එකක් විතරයි cancel කරන්න පුළුවන්.');
            abort_if(abs((float) $a->balance - (float) $a->amount) > 0.004, 422, 'Installments කපලා තියෙන advance එකක් cancel කරන්න බැහැ.');

            Ledger::post(
                $a->account_id, 'staff_advance_reversal', (float) $a->amount, now()->toDateString(), $a->branch_id,
                $request->user()->id, 'staff_advance', $a->id, $a->adv_no, 'Advance cancelled', true
            );
            $a->update(['status' => 'cancelled', 'balance' => 0]);
        }, 3);

        return response()->json(['ok' => true]);
    }
}