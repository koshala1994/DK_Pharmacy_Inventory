<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
     use SoftDeletes;

    protected $fillable = [
        'code', 'barcode', 'name', 'generic_name', 'strength', 'dosage_form', 'unit',
        'category_id', 'manufacturer', 'cost_price', 'selling_price', 'reorder_level',
        'rack', 'requires_prescription', 'is_controlled', 'is_active', 'notes',
    ];

    protected $casts = [
        'cost_price' => 'decimal:2',
        'selling_price' => 'decimal:2',
        'reorder_level' => 'integer',
        'requires_prescription' => 'boolean',
        'is_controlled' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function category() { return $this->belongsTo(Category::class); }
    public function batches()  { return $this->hasMany(ProductBatch::class); }
}
