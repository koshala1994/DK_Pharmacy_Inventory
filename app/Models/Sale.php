<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    protected $guarded = [];

    protected $casts = [
        'subtotal' => 'decimal:2',
        'item_discount_total' => 'decimal:2',
        'bill_discount_percent' => 'decimal:2',
        'bill_discount_amount' => 'decimal:2',
        'total' => 'decimal:2',
        'received_amount' => 'decimal:2',
        'change_amount' => 'decimal:2',
        'credit_amount' => 'decimal:2',
        'rx_verified' => 'boolean',
    ];

    public function items() { return $this->hasMany(SaleItem::class); }
    public function branch() { return $this->belongsTo(Branch::class); }
    public function cashier() { return $this->belongsTo(User::class, 'user_id'); }
    public function terminal() { return $this->belongsTo(PosTerminal::class); }
    public function customer() { return $this->belongsTo(Customer::class)->withTrashed(); }
}