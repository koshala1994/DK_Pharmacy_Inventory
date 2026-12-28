<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CustomerPayment extends Model
{
    protected $guarded = [];
    protected $casts = ['amount' => 'decimal:2'];

    public function customer() { return $this->belongsTo(Customer::class)->withTrashed(); }
    public function branch() { return $this->belongsTo(Branch::class); }
    public function user() { return $this->belongsTo(User::class); }
}