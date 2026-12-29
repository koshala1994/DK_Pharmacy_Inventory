<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DistRoute extends Model
{
    protected $fillable = ['name', 'notes', 'is_active'];
    protected $casts = ['is_active' => 'boolean'];
}