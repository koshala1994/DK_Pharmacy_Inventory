<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Supplier extends Model
{
    protected $fillable = ['name', 'phone', 'email', 'address', 'bank_name', 'bank_branch', 'account_name', 'account_no', 'payment_type', 'credit_period_days', 'is_active',];
    protected $casts = ['is_active' => 'boolean'];

    public function purchases() { return $this->hasMany(Purchase::class); }
}
