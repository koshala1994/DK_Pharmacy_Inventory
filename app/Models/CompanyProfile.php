<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CompanyProfile extends Model
{
    protected $fillable = ['name', 'contact', 'email'];

    public function locations(): HasMany
    {
        return $this->hasMany(CompanyLocation::class);
    }
}