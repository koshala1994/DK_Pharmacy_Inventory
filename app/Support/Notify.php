<?php

namespace App\Support;

use App\Models\BranchNotification;

class Notify
{
    public static function branch(
        int $branchId, string $type, string $title,
        ?string $body = null, ?string $url = null, ?string $permission = null
    ): void {
        BranchNotification::create([
            'branch_id' => $branchId,
            'type' => $type,
            'title' => $title,
            'body' => $body,
            'url' => $url,
            'permission' => $permission,
            'created_by' => auth()->id(),
        ]);
    }
}