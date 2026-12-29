<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DistOrderItem extends Model
{
    protected $guarded = [];
    protected $casts = ['unit_price' => 'decimal:2', 'disc_percent' => 'decimal:2', 'line_total' => 'decimal:2'];
}