<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index()
    {
        return User::with(['roles:id,name', 'branches:id,name'])->orderBy('name')->get()
            ->map(fn ($u) => $this->row($u));
    }

    // Users form එකේ dropdowns: ඔබට දෙන්න පුළුවන් roles සහ locations විතරයි
    public function options(Request $request)
    {
        $actor = $request->user();
        $isAdmin = $actor->hasRole('Admin');

        $roles = Role::with('permissions:id,name')->orderBy('name')->get()
            ->filter(function ($r) use ($actor, $isAdmin) {
                if ($isAdmin) return true;
                if ($r->name === 'Admin') return false;
                return $r->permissions->every(fn ($p) => $actor->can($p->name));
            })
            ->map(fn ($r) => [
                'id' => $r->id,
                'name' => $r->name,
                'permissions' => $r->permissions->pluck('name')->values(),
            ])
            ->values();

        $branches = ($isAdmin ? Branch::query() : $actor->branches())
            ->where('branches.is_active', true)
            ->orderBy('branches.name')
            ->get(['branches.id', 'branches.name', 'branches.code', 'branches.type']);

        return ['roles' => $roles, 'branches' => $branches];
    }

    public function show(Request $request, User $user)
    {
        $this->guardTarget($request, $user);
        return $this->row($user->load(['roles:id,name', 'branches:id,name']));
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $this->checkDefaultBranch($data);
        $this->authorizeRole($request, $data['role']);
        $this->authorizeBranches($request, $data['branch_ids'] ?? []);

        $user = User::create([
            'name' => $data['name'],
            'username' => $data['username'],
            'email' => $data['email'],
            'password' => $data['password'],
            'phone' => $data['phone'] ?? null,
            'default_branch_id' => $data['default_branch_id'] ?? null,
            'is_active' => $data['is_active'] ?? true,
        ]);
        $user->syncRoles([$data['role']]);
        $user->branches()->sync($data['branch_ids'] ?? []);

        return response()->json($this->row($user->load(['roles:id,name', 'branches:id,name'])), 201);
    }

    public function update(Request $request, User $user)
    {
        $this->guardTarget($request, $user);

        $data = $request->validate($this->rules($user));
        $this->checkDefaultBranch($data);
        $this->authorizeRole($request, $data['role']);
        $this->authorizeBranches($request, $data['branch_ids'] ?? []);

        $actor = $request->user();
        $currentRole = $user->roles->first()?->name;

        if ($actor->id === $user->id) {
            abort_if(($data['is_active'] ?? true) === false, 422, 'ඔබේම account එක disable කරන්න බැහැ.');
            abort_if($data['role'] !== $currentRole, 422, 'ඔබේම role එක වෙනස් කරන්න බැහැ.');
        }

        // අන්තිම active Admin කෙනාව demote / disable කරන්න බැහැ
        if ($currentRole === 'Admin' && ($data['role'] !== 'Admin' || ($data['is_active'] ?? true) === false)) {
            $otherAdmin = User::role('Admin')->where('is_active', true)->where('id', '!=', $user->id)->exists();
            abort_unless($otherAdmin, 422, 'අන්තිම active Admin කෙනාව වෙනස් කරන්න බැහැ.');
        }

        $user->fill(Arr::only($data, ['name', 'username', 'email', 'phone', 'is_active', 'default_branch_id']));
        if (!empty($data['password'])) {
            $user->password = $data['password'];
        }
        $user->save();

        $user->syncRoles([$data['role']]);
        $user->branches()->sync($data['branch_ids'] ?? []);

        // disable කළොත් හෝ වෙන කෙනෙක් password මාරු කළොත් පරණ sessions නවත්තනවා
        if (($data['is_active'] ?? true) === false || (!empty($data['password']) && $actor->id !== $user->id)) {
            $user->tokens()->delete();
        }

        return $this->row($user->load(['roles:id,name', 'branches:id,name']));
    }

    public function destroy(Request $request, User $user)
    {
        $this->guardTarget($request, $user);
        abort_if($request->user()->id === $user->id, 422, 'ඔබේම account එක delete කරන්න බැහැ.');

        if ($user->hasRole('Admin')) {
            $otherAdmin = User::role('Admin')->where('is_active', true)->where('id', '!=', $user->id)->exists();
            abort_unless($otherAdmin, 422, 'අන්තිම Admin කෙනාව delete කරන්න බැහැ.');
        }

        $user->tokens()->delete();
        $user->delete();
        return response()->json(['message' => 'Deleted']);
    }

    // ---------- helpers ----------

    private function rules(?User $user = null): array
    {
        return [
            'name' => 'required|string|max:100',
            'username' => ['required', 'string', 'min:3', 'max:50', 'regex:/^[A-Za-z0-9_.-]+$/',
                Rule::unique('users', 'username')->ignore($user?->id)],
            'email' => ['required', 'email', 'max:150', Rule::unique('users', 'email')->ignore($user?->id)],
            'password' => [$user ? 'nullable' : 'required', 'string', 'min:8', 'confirmed'],
            'phone' => 'nullable|string|max:30',
            'is_active' => 'boolean',
            'role' => 'required|string|exists:roles,name',
            'branch_ids' => 'required_unless:role,Admin|array',
            'branch_ids.*' => 'integer|exists:branches,id',
            'default_branch_id' => 'nullable|integer|exists:branches,id',
        ];
    }

    private function checkDefaultBranch(array $data): void
    {
        if (!empty($data['default_branch_id']) && !in_array($data['default_branch_id'], $data['branch_ids'] ?? [])) {
            throw ValidationException::withMessages([
                'default_branch_id' => 'Default location එක තෝරපු locations අතරින් එකක් වෙන්න ඕන.',
            ]);
        }
    }

    // Admin නොවන කෙනෙක් Admin role එක / තමන්ට නැති permissions තියෙන role එකක් දෙන්න බැහැ
    private function authorizeRole(Request $request, string $roleName): void
    {
        $actor = $request->user();
        if ($actor->hasRole('Admin')) return;

        abort_if($roleName === 'Admin', 403, 'Admin role එක දෙන්න පුළුවන් Admin කෙනෙකුට විතරයි.');

        $role = Role::findByName($roleName, 'web');
        foreach ($role->permissions as $p) {
            abort_unless($actor->can($p->name), 403, 'ඔබට නැති permissions තියෙන role එකක් දෙන්න බැහැ.');
        }
    }

    private function authorizeBranches(Request $request, array $ids): void
    {
        $actor = $request->user();
        if ($actor->hasRole('Admin')) return;

        $mine = $actor->branches()->pluck('branches.id')->all();
        abort_if(array_diff($ids, $mine), 403, 'ඔබට නැති location එකක් assign කරන්න බැහැ.');
    }

    private function guardTarget(Request $request, User $user): void
    {
        abort_if($user->hasRole('Admin') && !$request->user()->hasRole('Admin'), 403, 'Admin කෙනෙකුව වෙනස් කරන්න පුළුවන් Admin කෙනෙකුට විතරයි.');
    }

    private function row(User $u): array
    {
        return [
            'id' => $u->id,
            'name' => $u->name,
            'username' => $u->username,
            'email' => $u->email,
            'phone' => $u->phone,
            'is_active' => $u->is_active,
            'role' => $u->roles->first()?->name,
            'branches' => $u->branches->map(fn ($b) => ['id' => $b->id, 'name' => $b->name])->values(),
            'default_branch_id' => $u->default_branch_id,
        ];
    }
}