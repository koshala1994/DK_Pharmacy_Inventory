<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayrollRun extends Model
{
    protected $guarded = [];
    protected $casts = ['pay_date' => 'date:Y-m-d'];

    public function lines() { return $this->hasMany(PayrollLine::class); }
    public function branch() { return $this->belongsTo(Branch::class); }
    public function payAccount() { return $this->belongsTo(Account::class, 'pay_account_id'); }
    public function remitAccount() { return $this->belongsTo(Account::class, 'remit_account_id'); }
}