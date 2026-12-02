<?php

namespace App\Support;

class CurrentBranch
{
    public static function id(): int
    {
        abort_unless(app()->bound('current_branch_id'), 422, 'Select a branch first.');
        return (int) app('current_branch_id');
    }
}