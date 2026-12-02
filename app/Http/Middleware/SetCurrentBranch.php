<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetCurrentBranch
{
     public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        $branchId = (int) $request->header('X-Branch-Id');

        if ($user && $branchId) {
            $allowed = $user->hasRole('Admin')
                || $user->branches()->where('branches.id', $branchId)->exists();
            abort_unless($allowed, 403, 'No access to this branch.');
            app()->instance('current_branch_id', $branchId);
        }

        return $next($request);
    }
}
