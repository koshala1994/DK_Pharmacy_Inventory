<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Expense extends Model
{
    use SoftDeletes;

    protected $guarded = [];
    protected $casts = ['amount' => 'decimal:2', 'expense_date' => 'date:Y-m-d'];

    public function category() { return $this->belongsTo(ExpenseCategory::class, 'category_id'); }
    public function account() { return $this->belongsTo(Account::class); }
    public function user() { return $this->belongsTo(User::class); }
}