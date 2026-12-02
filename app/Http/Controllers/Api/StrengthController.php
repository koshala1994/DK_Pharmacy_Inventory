<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Strength;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class StrengthController extends Controller
{
     public function index()
    {
        $used = Product::withTrashed()->whereNotNull('strength')
            ->selectRaw('strength, count(*) as c')->groupBy('strength')->pluck('c', 'strength');

        return Strength::orderBy('name')->get()->map(fn ($s) => [
            'id' => $s->id,
            'name' => $s->name,
            'used' => (int) ($used[$s->name] ?? 0),
        ]);
    }

    public function store(Request $request)
    {
        $request->merge(['name' => trim((string) $request->input('name'))]);
        $data = $request->validate(['name' => 'required|string|max:30|unique:strengths,name']);
        return response()->json(Strength::create($data), 201);
    }

    public function update(Request $request, Strength $strength)
    {
        $request->merge(['name' => trim((string) $request->input('name'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:30', Rule::unique('strengths', 'name')->ignore($strength->id)],
        ]);

        DB::transaction(function () use ($strength, $data) {
            // නම වෙනස් කළොත් ඒක පාවිච්චි කරන products වලත් වෙනස් වෙනවා
            Product::withTrashed()->where('strength', $strength->name)->update(['strength' => $data['name']]);
            $strength->update($data);
        });

        return $strength;
    }

    public function destroy(Strength $strength)
    {
        abort_if(
            Product::withTrashed()->where('strength', $strength->name)->exists(),
            422,
            'This strength is used by products. Change those products first.'
        );
        $strength->delete();
        return response()->json(['message' => 'Deleted']);
    }
}
