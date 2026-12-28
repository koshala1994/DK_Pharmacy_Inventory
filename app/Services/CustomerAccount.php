<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\CustomerLedger;

class CustomerAccount
{
    // amount: + = customer ගෙවන්න තියෙන ගාණ වැඩි වෙනවා, − = අඩු වෙනවා
    public static function post(
        int $customerId,
        string $type,
        float $amount,
        ?int $branchId,
        ?int $userId,
        ?string $refType = null,
        ?int $refId = null,
        ?string $refNo = null,
        ?string $notes = null
    ): CustomerLedger {
        $c = Customer::withTrashed()->where('id', $customerId)->lockForUpdate()->first();
        $new = round((float) $c->balance + $amount, 2);
        $c->update(['balance' => $new]);

        return CustomerLedger::create([
            'customer_id' => $c->id,
            'branch_id' => $branchId,
            'user_id' => $userId,
            'type' => $type,
            'amount' => round($amount, 2),
            'balance_after' => $new,
            'ref_type' => $refType,
            'ref_id' => $refId,
            'ref_no' => $refNo,
            'notes' => $notes,
        ]);
    }
}