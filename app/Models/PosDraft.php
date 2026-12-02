<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PosDraft extends Model
{
    protected $guarded = [];
    protected $casts = ['data' => 'array'];
}