<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SaleReturnItem extends Model
{
    protected $guarded = [];
    protected $casts = ['refund_amount' => 'decimal:2'];
}