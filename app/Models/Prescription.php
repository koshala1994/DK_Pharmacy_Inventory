<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Prescription extends Model
{
    protected $guarded = [];
    protected $casts = ['ai_result' => 'array', 'verified_items' => 'array'];

    public function uploader() { return $this->belongsTo(User::class, 'uploaded_by'); }
    public function verifier() { return $this->belongsTo(User::class, 'verified_by'); }
    public function sale() { return $this->belongsTo(Sale::class); }
}