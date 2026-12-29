<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DistVehicle extends Model
{
    protected $fillable = ['reg_no', 'driver_name', 'phone', 'is_active'];
    protected $casts = ['is_active' => 'boolean'];
}