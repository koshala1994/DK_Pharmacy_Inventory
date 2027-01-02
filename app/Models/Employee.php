<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Employee extends Model
{
    protected $guarded = [];

    protected $casts = [
        'basic_salary' => 'decimal:2',
        'fixed_allowance' => 'decimal:2',
        'ot_rate' => 'decimal:2',
        'epf_applicable' => 'boolean',
        'is_active' => 'boolean',
        'joined_on' => 'date:Y-m-d',
        'resigned_on' => 'date:Y-m-d',
    ];
}