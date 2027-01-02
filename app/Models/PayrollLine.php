<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayrollLine extends Model
{
    protected $guarded = [];
    protected $casts = ['advance_details' => 'array', 'epf_applicable' => 'boolean'];
}