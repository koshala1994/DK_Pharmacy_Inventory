<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StockAdjustmentItem extends Model
{
    protected $guarded = [];
    protected $casts = ['cost_price' => 'decimal:2'];
}