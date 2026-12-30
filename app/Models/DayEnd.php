<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DayEnd extends Model
{
    protected $guarded = [];
    protected $casts = ['business_date' => 'date:Y-m-d'];

    public function branch() { return $this->belongsTo(Branch::class); }
    public function closer() { return $this->belongsTo(User::class, 'closed_by'); }
    public function cashAccount() { return $this->belongsTo(Account::class, 'cash_account_id'); }
    public function bankAccount() { return $this->belongsTo(Account::class, 'bank_account_id'); }
}