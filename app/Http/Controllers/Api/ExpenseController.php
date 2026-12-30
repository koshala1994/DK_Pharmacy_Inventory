<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Account;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Services\Ledger;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ExpenseController extends Controller
{
    public function categories()
    {
        return ExpenseCategory::orderBy('name')->get();
    }

    public function storeCategory(Request $request)
    {
        $data = $request->validate(['name' => 'required|string|max:80|unique:expense_categories,name']);
        return response()->json(ExpenseCategory::create($data), 201);
    }

    public function updateCategory(Request $request, ExpenseCategory $expenseCategory)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique('expense_categories', 'name')->ignore($expenseCategory->id)],
            'is_active' => 'boolean',
        ]);
        $expenseCategory->update($data);
        return $expenseCategory;
    }

    public function index(Request $request)
    {
        $b = CurrentBranch::id();

        $base = Expense::where('branch_id', $b);
        if ($request->filled('from')) $base->whereDate('expense_date', '>=', $request->query('from'));
        if ($request->filled('to')) $base->whereDate('expense_date', '<=', $request->query('to'));
        if ($request->filled('category_id')) $base->where('category_id', $request->query('category_id'));
        if ($s = trim((string) $request->query('search', ''))) {
            $base->where(fn ($w) => $w->where('payee', 'like', "%$s%")->orWhere('reference', 'like', "%$s%")
                ->orWhere('notes', 'like', "%$s%")->orWhere('exp_no', 'like', "%$s%"));
        }

        $total = (float) (clone $base)->sum('amount');
        $page = (clone $base)->with(['category:id,name', 'account:id,name', 'user:id,name'])
            ->orderByDesc('expense_date')->orderByDesc('id')->paginate(20);

        return response()->json($page->toArray() + ['summary' => ['total' => $total]]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'category_id' => 'required|integer|exists:expense_categories,id',
            'expense_date' => 'required|date|before_or_equal:today',
            'amount' => 'required|numeric|min:0.01|max:99999999',
            'account_id' => 'required|integer',
            'payee' => 'nullable|string|max:120',
            'reference' => 'nullable|string|max:60',
            'notes' => 'nullable|string|max:255',
        ]);

        $b = CurrentBranch::id();
        $userId = $request->user()->id;
        $acc = Account::visible($b)->find($data['account_id']);
        abort_if(!$acc, 422, 'Account එක හොයාගන්න බැහැ.');

        $exp = DB::transaction(function () use ($data, $b, $userId) {
            $e = Expense::create($data + [
                'exp_no' => 'TMP-' . Str::random(10), 'branch_id' => $b, 'user_id' => $userId,
            ]);
            $e->update(['exp_no' => 'EXP-' . str_pad($e->id, 6, '0', STR_PAD_LEFT)]);

            Ledger::post(
                $e->account_id, 'expense', -(float) $data['amount'], $data['expense_date'], $b, $userId,
                'expense', $e->id, $e->exp_no, $data['payee'] ?? null
            );

            return $e;
        }, 3);

        return response()->json($exp->fresh()->load(['category:id,name', 'account:id,name']), 201);
    }

    // Delete: ledger එකේ reverse entry එකක් එක්ක (account එකට ආපහු එකතු වෙනවා)
    public function destroy(Request $request, Expense $expense)
    {
        abort_unless((int) $expense->branch_id === CurrentBranch::id(), 404);

        DB::transaction(function () use ($expense, $request) {
            $e = Expense::lockForUpdate()->find($expense->id);
            abort_if(!$e, 404);

            Ledger::post(
                $e->account_id, 'expense_reversal', (float) $e->amount, now()->toDateString(), $e->branch_id,
                $request->user()->id, 'expense', $e->id, $e->exp_no, 'Deleted expense', true
            );
            $e->delete();
        }, 3);

        return response()->json(['ok' => true]);
    }
}