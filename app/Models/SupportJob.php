<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class SupportJob extends Model
{
    protected $fillable = [
        'code', 'user_id', 'company', 'location', 'address', 'contact', 'message',
        'voice_path', 'voice_seconds', 'status', 'resolved_at',
        'rating', 'feedback_comment', 'feedback_at',
    ];

    protected $casts = [
        'resolved_at' => 'datetime',
        'feedback_at' => 'datetime',
    ];

    // React ekata yana shape eka
    public function toChat(): array
    {
        return [
            'id'           => $this->code,
            'dbId'         => $this->id,
            'company'      => $this->company,
            'location'     => $this->location,
            'address'      => $this->address,
            'contact'      => $this->contact,
            'message'      => $this->message,
            'hasVoice'     => (bool) $this->voice_path,
            'voiceUrl'     => $this->voice_path ? Storage::disk('public')->url($this->voice_path) : null,
            'voiceSeconds' => $this->voice_seconds,
            'status'       => $this->status,
            'createdAt'    => $this->created_at?->toIso8601String(),
            'feedback'     => $this->rating ? [
                'rating'  => $this->rating,
                'comment' => $this->feedback_comment,
                'at'      => $this->feedback_at?->toIso8601String(),
            ] : null,
        ];
    }
}