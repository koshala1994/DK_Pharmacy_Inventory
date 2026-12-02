<?php
namespace App\Support;

class PermissionTree
{
    public static function all(): array
    {
        $names = [];
        foreach (config('pharmacy_permissions') as $module => $m) {
            foreach (($m['groups'] ?? []) as $group => $g) {
                foreach (array_keys($g['actions'] ?? []) as $action) {
                    $names[] = "$module.$group.$action";
                }
            }
        }
        return $names;
    }
}