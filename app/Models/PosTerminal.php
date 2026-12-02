<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PosTerminal extends Model
{
    protected $fillable = ['branch_id', 'code', 'name', 'next_no', 'is_active'];
    protected $casts = ['is_active' => 'boolean'];

    public function branch() { return $this->belongsTo(Branch::class); }
}