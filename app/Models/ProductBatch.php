<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProductBatch extends Model
{
     protected $guarded = [];
    protected $casts = [
        'cost_price' => 'decimal:2',
        'selling_price' => 'decimal:2',
        'qty_on_hand' => 'integer',
    ];

    public function product() { return $this->belongsTo(Product::class); }
}
