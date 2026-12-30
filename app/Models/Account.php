<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Account extends Model
{
    protected $guarded = [];
    protected $casts = ['opening_balance' => 'decimal:2', 'balance' => 'decimal:2', 'is_active' => 'boolean'];

    // මේ location එකේ accounts + සමාගම පුරා (branch නැති) accounts
    public function scopeVisible($q, int $branchId)
    {
        return $q->where(fn ($w) => $w->whereNull('branch_id')->orWhere('branch_id', $branchId));
    }

    public function branch() { return $this->belongsTo(Branch::class); }
}