<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SaleReturn extends Model
{
    protected $guarded = [];
    protected $casts = ['refund_total' => 'decimal:2', 'restock' => 'boolean'];

    public function items() { return $this->hasMany(SaleReturnItem::class); }
    public function sale() { return $this->belongsTo(Sale::class); }
    public function branch() { return $this->belongsTo(Branch::class); }
    public function cashier() { return $this->belongsTo(User::class, 'user_id'); }
}