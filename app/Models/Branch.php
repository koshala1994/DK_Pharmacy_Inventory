<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Branch extends Model
{
    protected $fillable = ['name', 'code', 'phone', 'address', 'is_active', 'type', 'warehouse_id'];
    protected $casts = ['is_active' => 'boolean'];

    public function users() { return $this->belongsToMany(User::class); }

    public function warehouse() { return $this->belongsTo(Branch::class, 'warehouse_id'); }
}