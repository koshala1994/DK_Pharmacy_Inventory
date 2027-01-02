<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Support\CurrentBranch;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StaffController extends Controller
{
    public function index(Request $request)
    {
        $b = CurrentBranch::id();

        $q = Employee::where('branch_id', $b);
        if ($s = trim((string) $request->query('search', ''))) {
            $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('code', 'like', "%$s%")
                ->orWhere('nic', 'like', "%$s%")->orWhere('phone', 'like', "%$s%"));
        }
        match ($request->query('status')) {
            'active' => $q->where('is_active', true),
            'inactive' => $q->where('is_active', false),
            default => null,
        };

        $active = Employee::where('branch_id', $b)->where('is_active', true);
        $summary = ['active' => (clone $active)->count(), 'basic_total' => (float) (clone $active)->sum('basic_salary')];

        $page = $q->orderBy('name')->paginate(min(max((int) $request->query('per_page', 20), 1), 200));

        return response()->json($page->toArray() + ['summary' => $summary]);
    }

    public function show(Employee $employee)
    {
        abort_unless((int) $employee->branch_id === CurrentBranch::id(), 404);
        return $employee;
    }

    public function store(Request $request)
    {
        $d = $this->prepare($request->validate($this->rules()));

        $e = Employee::create($d + ['branch_id' => CurrentBranch::id(), 'code' => 'TMP-' . Str::random(8)]);
        $e->update(['code' => 'E' . str_pad($e->id, 4, '0', STR_PAD_LEFT)]);

        return response()->json($e->fresh(), 201);
    }

    public function update(Request $request, Employee $employee)
    {
        abort_unless((int) $employee->branch_id === CurrentBranch::id(), 404);
        $employee->update($this->prepare($request->validate($this->rules($employee->id))));
        return $employee->fresh();
    }

    private function rules(?int $ignore = null): array
    {
        return [
            'name' => 'required|string|max:150',
            'nic' => 'nullable|string|max:20',
            'phone' => 'nullable|string|max:30',
            'address' => 'nullable|string|max:255',
            'designation' => 'nullable|string|max:80',
            'joined_on' => 'nullable|date',
            'resigned_on' => 'nullable|date',
            'basic_salary' => 'required|numeric|min:0|max:99999999',
            'fixed_allowance' => 'nullable|numeric|min:0|max:99999999',
            'ot_rate' => 'nullable|numeric|min:0|max:99999',
            'epf_applicable' => 'boolean',
            'epf_no' => 'nullable|string|max:30',
            'bank_name' => 'nullable|string|max:100',
            'bank_branch' => 'nullable|string|max:100',
            'account_no' => 'nullable|string|max:40',
            'emergency_name' => 'nullable|string|max:100',
            'emergency_phone' => 'nullable|string|max:30',
            'notes' => 'nullable|string|max:500',
            'is_active' => 'boolean',
            'user_id' => ['nullable', 'integer', 'exists:users,id', Rule::unique('employees', 'user_id')->ignore($ignore)],
        ];
    }

    private function prepare(array $d): array
    {
        $d['fixed_allowance'] = $d['fixed_allowance'] ?? 0;
        if (!empty($d['resigned_on'])) $d['is_active'] = false;    // resign කළාම inactive
        return $d;
    }
}