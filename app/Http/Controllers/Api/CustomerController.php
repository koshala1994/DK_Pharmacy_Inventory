<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerLedger;
use App\Models\CustomerPayment;
use App\Models\Sale;
use App\Services\CustomerAccount;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $q = Customer::query();

        if ($s = trim((string) $request->query('search', ''))) {
            $q->where(function ($w) use ($s) {
                $w->where('name', 'like', "%$s%")
                  ->orWhere('phone', 'like', "%$s%")
                  ->orWhere('code', 'like', "%$s%")
                  ->orWhere('nic', 'like', "%$s%");
            });
        }

        match ($request->query('filter')) {
            'due' => $q->where('balance', '>', 0),
            'credit' => $q->where('credit_allowed', true),
            'inactive' => $q->where('is_active', false),
            default => null,
        };

        $page = $q->orderBy('name')->paginate(20);

        return response()->json($page->toArray() + [
            'summary' => [
                'count' => Customer::count(),
                'with_balance' => Customer::where('balance', '>', 0)->count(),
                'receivable' => (float) Customer::where('balance', '>', 0)->sum('balance'),
            ],
        ]);
    }

    public function show(Customer $customer)
    {
        $sales = Sale::with('branch:id,name')->where('customer_id', $customer->id)
            ->orderByDesc('id')->limit(20)
            ->get(['id', 'invoice_no', 'branch_id', 'total', 'credit_amount', 'status', 'created_at']);

        return ['customer' => $customer, 'sales' => $sales];
    }

    public function ledger(Customer $customer)
    {
        return CustomerLedger::with(['user:id,name', 'branch:id,name'])
            ->where('customer_id', $customer->id)
            ->orderByDesc('id')->paginate(20);
    }

    public function store(Request $request)
    {
        $data = $this->prepare($request->validate($this->rules()));

        $c = Customer::create($data + ['code' => 'TMP-' . Str::random(8)]);
        $c->update(['code' => 'C' . str_pad($c->id, 5, '0', STR_PAD_LEFT)]);

        return response()->json($c->fresh(), 201);
    }

    public function update(Request $request, Customer $customer)
    {
        $customer->update($this->prepare($request->validate($this->rules())));
        return $customer->fresh();
    }

    public function destroy(Customer $customer)
    {
        abort_if(abs((float) $customer->balance) > 0.004, 422, 'Balance එකක් තියෙන customer කෙනෙක් delete කරන්න බැහැ. මුලින් balance එක settle කරන්න.');
        $customer->delete();
        return response()->json(['ok' => true]);
    }

    // ගෙවීමක් ලැබුණා (හිඟය අඩු වෙනවා)
    public function payment(Request $request, Customer $customer)
    {
        $data = $request->validate([
            'amount' => 'required|numeric|min:0.01|max:99999999',
            'method' => 'required|in:cash,card,bank,other',
            'reference' => 'nullable|string|max:60',
            'notes' => 'nullable|string|max:255',
        ]);

        $branch = CurrentBranch::id();
        $userId = $request->user()->id;
        $amount = round((float) $data['amount'], 2);

        [$p, $after] = DB::transaction(function () use ($data, $customer, $branch, $userId, $amount) {
            $p = CustomerPayment::create([
                'receipt_no' => 'TMP-' . Str::random(10),
                'customer_id' => $customer->id,
                'branch_id' => $branch,
                'user_id' => $userId,
                'amount' => $amount,
                'method' => $data['method'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
            ]);
            $p->update(['receipt_no' => 'RCP-' . str_pad($p->id, 6, '0', STR_PAD_LEFT)]);

            $row = CustomerAccount::post(
                $customer->id, 'payment', -$amount, $branch, $userId,
                'payment', $p->id, $p->receipt_no, $data['notes'] ?? null
            );

            return [$p, (float) $row->balance_after];
        }, 3);

        $out = $p->fresh()->load(['customer:id,code,name,phone', 'branch:id,name,address,phone', 'user:id,name']);

        return response()->json($out->toArray() + ['balance_after' => $after], 201);
    }

    // අතින් balance එක වෙනස් කරන්න (opening balance, write-off): + හිඟය වැඩි, − අඩු
    public function adjust(Request $request, Customer $customer)
    {
        $data = $request->validate([
            'amount' => 'required|numeric|not_in:0|min:-99999999|max:99999999',
            'reason' => 'required|string|max:255',
        ]);

        DB::transaction(fn () => CustomerAccount::post(
            $customer->id, 'adjustment', round((float) $data['amount'], 2),
            CurrentBranch::id(), $request->user()->id, 'adjustment', null, null, $data['reason']
        ), 3);

        return $customer->fresh();
    }

    // ---- POS ----

    public function posSearch(Request $request)
    {
        $s = trim((string) $request->query('q', ''));

        $q = Customer::where('is_active', true);
        if ($s !== '') {
            $q->where(function ($w) use ($s) {
                $w->where('name', 'like', "%$s%")
                  ->orWhere('phone', 'like', "%$s%")
                  ->orWhere('code', 'like', "%$s%");
            });
        }

        return $q->orderBy('name')->limit(10)
            ->get(['id', 'code', 'name', 'phone', 'balance', 'credit_allowed', 'credit_limit']);
    }

    // POS එකෙන් ඉක්මනින් customer කෙනෙක් හදන්න
    public function posStore(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:150',
            'phone' => 'nullable|string|max:30',
        ]);

        $c = Customer::create($data + ['code' => 'TMP-' . Str::random(8)]);
        $c->update(['code' => 'C' . str_pad($c->id, 5, '0', STR_PAD_LEFT)]);

        return response()->json(
            $c->fresh()->only(['id', 'code', 'name', 'phone', 'balance', 'credit_allowed', 'credit_limit']),
            201
        );
    }

    // ---- helpers ----

    private function rules(): array
    {
        return [
            'name' => 'required|string|max:150',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:150',
            'nic' => 'nullable|string|max:20',
            'birthday' => 'nullable|date|before:tomorrow',
            'address' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:2000',
            'credit_allowed' => 'boolean',
            'credit_limit' => 'nullable|numeric|min:0|max:99999999',
            'credit_days' => 'nullable|integer|min:0|max:365',
            'is_active' => 'boolean',
        ];
    }

    private function prepare(array $d): array
    {
        $d['credit_limit'] = $d['credit_limit'] ?? 0;
        $d['credit_days'] = $d['credit_days'] ?? 0;
        return $d;
    }
}