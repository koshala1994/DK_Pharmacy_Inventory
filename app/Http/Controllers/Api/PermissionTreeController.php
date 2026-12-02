<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;

class PermissionTreeController extends Controller
{
    public function __invoke()
    {
        $tree = [];

        foreach ((array) config('pharmacy_permissions') as $module => $m) {
            $groups = [];

            foreach (($m['groups'] ?? []) as $group => $g) {
                $actions = [];
                foreach (($g['actions'] ?? []) as $action => $label) {
                    $actions[] = ['name' => "$module.$group.$action", 'label' => $label];
                }
                $groups[] = ['key' => $group, 'label' => $g['label'] ?? $group, 'actions' => $actions];
            }

            $tree[] = ['key' => $module, 'label' => $m['label'] ?? $module, 'groups' => $groups];
        }

        return response()->json($tree);
    }
}