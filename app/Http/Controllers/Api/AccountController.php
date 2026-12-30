<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\AccountTransaction;
use App\Services\Ledger;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AccountController extends Controller
{
    public function index()
    {
        $rows = Account::visible(CurrentBranch::id())->with('branch:id,name')
            ->orderBy('type')->orderBy('name')->get();

        return [
            'accounts' => $rows,
            'totals' => [
                'cash' => (float) $rows->where('type', 'cash')->where('is_active', true)->sum('balance'),
                'bank' => (float) $rows->where('type', 'bank')->where('is_active', true)->sum('balance'),
            ],
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'type' => 'required|in:cash,bank',
            'company_wide' => 'boolean',
            'bank_name' => 'nullable|string|max:100',
            'account_no' => 'nullable|string|max:40',
            'opening_balance' => 'nullable|numeric|min:-99999999|max:99999999',
        ]);

        $branch = CurrentBranch::id();
        $userId = $request->user()->id;
        $opening = round((float) ($data['opening_balance'] ?? 0), 2);

        // cash account එකක් හැම විටම මේ location එකට. bank account එක company wide කරන්න පුළුවන්
        $branchId = ($data['type'] === 'bank' && $request->boolean('company_wide')) ? null : $branch;

        $acc = DB::transaction(function () use ($data, $branchId, $branch, $userId, $opening) {
            $a = Account::create([
                'name' => $data['name'],
                'type' => $data['type'],
                'branch_id' => $branchId,
                'bank_name' => $data['bank_name'] ?? null,
                'account_no' => $data['account_no'] ?? null,
                'opening_balance' => $opening,
                'balance' => 0,
            ]);

            if (abs($opening) > 0.004) {
                Ledger::post($a->id, 'opening', $opening, null, $branch, $userId, 'account', $a->id, null, 'Opening balance');
            }

            return $a;
        }, 3);

        return response()->json($acc->fresh(), 201);
    }

    public function update(Request $request, Account $account)
    {
        $this->visible($account);

        $data = $request->validate([
            'name' => 'required|string|max:100',
            'bank_name' => 'nullable|string|max:100',
            'account_no' => 'nullable|string|max:40',
            'is_active' => 'boolean',
        ]);

        $account->update($data);
        return $account->fresh();
    }

    public function ledger(Request $request, Account $account)
    {
        $this->visible($account);

        $q = AccountTransaction::with('user:id,name')->where('account_id', $account->id);
        if ($request->filled('from')) $q->whereDate('txn_date', '>=', $request->query('from'));
        if ($request->filled('to')) $q->whereDate('txn_date', '<=', $request->query('to'));
        if ($t = $request->query('type')) $q->where('type', $t);

        return $q->orderByDesc('id')->paginate(20);
    }

    // Deposit / Withdrawal / Adjustment
    public function entry(Request $request, Account $account)
    {
        $this->visible($account);

        $data = $request->validate([
            'type' => 'required|in:deposit,withdrawal,adjustment',
            'amount' => 'required|numeric|not_in:0|min:-99999999|max:99999999',
            'date' => 'nullable|date|before_or_equal:today',
            'notes' => 'required|string|max:255',
        ]);

        $amt = round((float) $data['amount'], 2);
        if ($data['type'] !== 'adjustment') {
            abort_if($amt < 0, 422, 'Amount එක ධන (positive) වෙන්න ඕන.');
            if ($data['type'] === 'withdrawal') $amt = -$amt;
        }

        DB::transaction(fn () => Ledger::post(
            $account->id, $data['type'], $amt, $data['date'] ?? null,
            CurrentBranch::id(), $request->user()->id, 'manual', null, null, $data['notes']
        ), 3);

        return $account->fresh();
    }

    // Account දෙකක් අතර (උදා: cash → bank)
    public function transfer(Request $request)
    {
        $data = $request->validate([
            'from_account_id' => 'required|integer|different:to_account_id',
            'to_account_id' => 'required|integer',
            'amount' => 'required|numeric|min:0.01|max:99999999',
            'date' => 'nullable|date|before_or_equal:today',
            'notes' => 'nullable|string|max:255',
        ]);

        $b = CurrentBranch::id();
        $from = Account::visible($b)->findOrFail($data['from_account_id']);
        $to = Account::visible($b)->findOrFail($data['to_account_id']);
        $amt = round((float) $data['amount'], 2);
        $userId = $request->user()->id;

        DB::transaction(function () use ($from, $to, $amt, $data, $b, $userId) {
            // deadlock වළක්වන්න id පිළිවෙළට post කරනවා
            $ordered = $from->id < $to->id ? [[$from, -$amt, 'transfer_out'], [$to, $amt, 'transfer_in']]
                                           : [[$to, $amt, 'transfer_in'], [$from, -$amt, 'transfer_out']];
            $rows = [];
            foreach ($ordered as [$acc, $signed, $type]) {
                $rows[] = Ledger::post(
                    $acc->id, $type, $signed, $data['date'] ?? null, $b, $userId, 'transfer', null, null,
                    ($data['notes'] ?? '') ?: ($type === 'transfer_out' ? "To {$to->name}" : "From {$from->name}")
                );
            }
            $no = 'TRF-' . str_pad(min(array_map(fn ($r) => $r->id, $rows)), 6, '0', STR_PAD_LEFT);
            foreach ($rows as $r) $r->update(['ref_no' => $no]);
        }, 3);

        return response()->json(['ok' => true]);
    }

    private function visible(Account $a): void
    {
        abort_unless($a->branch_id === null || (int) $a->branch_id === CurrentBranch::id(), 404);
    }
}