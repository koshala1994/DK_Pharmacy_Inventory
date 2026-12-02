<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index()
    {
        // withCount('users') වෙනුවට pivot table එකෙන් කෙලින්ම
        $counts = DB::table('model_has_roles')
            ->where('model_type', User::class)
            ->selectRaw('role_id, count(*) as c')
            ->groupBy('role_id')
            ->pluck('c', 'role_id');

        return Role::with('permissions:id,name')->orderBy('name')->get()
            ->map(fn ($r) => [
                'id' => $r->id,
                'name' => $r->name,
                'users_count' => (int) ($counts[$r->id] ?? 0),
                'permissions' => $r->permissions->pluck('name')->values(),
            ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:50|unique:roles,name',
            'permissions' => 'array',
            'permissions.*' => 'string|exists:permissions,name',
        ]);

        $role = Role::create(['name' => $data['name'], 'guard_name' => 'web']);
        $role->syncPermissions($data['permissions'] ?? []);

        return response()->json(['id' => $role->id], 201);
    }

    public function update(Request $request, Role $role)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:50', Rule::unique('roles', 'name')->ignore($role->id)],
            'permissions' => 'array',
            'permissions.*' => 'string|exists:permissions,name',
        ]);

        // Admin role එක protected: නම / permissions වෙනස් කරන්න බැහැ
        if ($role->name !== 'Admin') {
            $role->update(['name' => $data['name']]);
            $role->syncPermissions($data['permissions'] ?? []);
        }

        return response()->json(['message' => 'Updated']);
    }

    public function destroy(Role $role)
    {
        abort_if($role->name === 'Admin', 422, 'Admin role cannot be deleted.');

        $inUse = DB::table('model_has_roles')->where('role_id', $role->id)->exists();
        abort_if($inUse, 422, 'Role is assigned to users.');

        $role->delete();
        return response()->json(['message' => 'Deleted']);
    }
}