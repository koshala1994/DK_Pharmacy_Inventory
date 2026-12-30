<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AccountTransaction extends Model
{
    protected $guarded = [];
    protected $casts = ['amount' => 'decimal:2', 'balance_after' => 'decimal:2', 'txn_date' => 'date:Y-m-d'];

    public function user() { return $this->belongsTo(User::class); }
}