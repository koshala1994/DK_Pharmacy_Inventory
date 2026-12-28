<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SupportTicket extends Model
{
    protected $fillable = ['remote_ref', 'created_by', 'location_id', 'message', 'has_audio', 'status', 'rating', 'feedback'];
    protected $casts = ['has_audio' => 'boolean'];
}