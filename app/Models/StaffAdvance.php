<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StaffAdvance extends Model
{
    protected $guarded = [];
    protected $casts = ['amount' => 'decimal:2', 'installment' => 'decimal:2', 'balance' => 'decimal:2', 'issued_on' => 'date:Y-m-d'];

    public function employee() { return $this->belongsTo(Employee::class); }
}