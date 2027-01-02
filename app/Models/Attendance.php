<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Attendance extends Model
{
    protected $guarded = [];
    protected $casts = ['att_date' => 'date:Y-m-d', 'ot_hours' => 'decimal:1'];
}