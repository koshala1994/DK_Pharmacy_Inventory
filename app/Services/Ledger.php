<?php

namespace App\Services;

use App\Models\Account;
use App\Models\AccountTransaction;

class Ledger
{
    // amount: + = account එකට ඇතුළට, − = පිටතට
    public static function post(
        int $accountId,
        string $type,
        float $amount,
        ?string $date,
        ?int $branchId,
        ?int $userId,
        ?string $refType = null,
        ?int $refId = null,
        ?string $refNo = null,
        ?string $notes = null,
        bool $allowInactive = false
    ): AccountTransaction {
        $a = Account::where('id', $accountId)->lockForUpdate()->first();
        abort_if(!$a, 422, 'Account එක හොයාගන්න බැහැ.');
        abort_if(!$a->is_active && !$allowInactive, 422, "{$a->name}: account එක inactive.");

        $new = round((float) $a->balance + $amount, 2);
        $a->update(['balance' => $new]);

        return AccountTransaction::create([
            'account_id' => $a->id,
            'txn_date' => $date ?: now()->toDateString(),
            'type' => $type,
            'amount' => round($amount, 2),
            'balance_after' => $new,
            'branch_id' => $branchId,
            'user_id' => $userId,
            'ref_type' => $refType,
            'ref_id' => $refId,
            'ref_no' => $refNo,
            'notes' => $notes,
        ]);
    }
}