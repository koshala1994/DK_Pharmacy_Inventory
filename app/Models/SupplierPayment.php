<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SupplierPayment extends Model
{
    protected $guarded = [];
    protected $casts = ['amount' => 'decimal:2', 'paid_date' => 'date:Y-m-d'];

    public function items() { return $this->hasMany(SupplierPaymentItem::class); }
    public function supplier() { return $this->belongsTo(Supplier::class); }
    public function account() { return $this->belongsTo(Account::class); }
    public function branch() { return $this->belongsTo(Branch::class); }
    public function user() { return $this->belongsTo(User::class); }
}