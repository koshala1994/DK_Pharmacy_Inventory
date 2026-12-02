<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
    $data = $request->validate([
        'email' => 'required|string',      // email හෝ username
        'password' => 'required|string',
    ]);

    $user = User::where('email', $data['email'])
        ->orWhere('username', $data['email'])
        ->first();

    if (!$user || !Hash::check($data['password'], $user->password)) {
        throw ValidationException::withMessages(['email' => 'Username/email or password is incorrect.']);
    }
    if (!$user->is_active) {
        throw ValidationException::withMessages(['email' => 'This account is disabled.']);
    }

    $token = $user->createToken('web')->plainTextToken;

    return response()->json(['token' => $token, 'user' => $this->payload($user)]);
    }

    public function me(Request $request)
    {
        return response()->json($this->payload($request->user()));
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out']);
    }

    private function payload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'username' => $user->username,
            'roles' => $user->getRoleNames(),
            'is_admin' => $user->hasRole('Admin'),
            'permissions' => $user->getAllPermissions()->pluck('name')->values(),
            'branches' => $user->hasRole('Admin')
                ? \App\Models\Branch::where('is_active', true)->get(['id', 'name', 'code', 'type'])
                : $user->branches()->where('is_active', true)->get(['branches.id', 'branches.name', 'branches.code', 'branches.type']),
            'default_branch_id' => $user->default_branch_id,
        ];
    }
}