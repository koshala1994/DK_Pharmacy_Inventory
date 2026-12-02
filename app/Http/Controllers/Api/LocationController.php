<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\ProductBatch;
use App\Models\Purchase;
use App\Models\TransferNote;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LocationController extends Controller
{
    public function index()
    {
        $stock = ProductBatch::selectRaw('branch_id, sum(qty_on_hand) as qty')
            ->groupBy('branch_id')->pluck('qty', 'branch_id');

        $pending = TransferNote::where('status', 'pending')
            ->selectRaw('to_branch_id, count(*) as c')->groupBy('to_branch_id')->pluck('c', 'to_branch_id');

        return Branch::with('warehouse:id,name')
            ->orderByRaw("type = 'warehouse' desc")->orderBy('name')->get()
            ->map(fn ($b) => [
                'id' => $b->id,
                'name' => $b->name,
                'code' => $b->code,
                'type' => $b->type,
                'warehouse_id' => $b->warehouse_id,
                'warehouse_name' => $b->warehouse?->name,
                'phone' => $b->phone,
                'address' => $b->address,
                'is_active' => $b->is_active,
                'stock_qty' => (int) ($stock[$b->id] ?? 0),
                'pending_incoming' => (int) ($pending[$b->id] ?? 0),
            ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules($request));
        $data['code'] = strtoupper($data['code']);
        if ($data['type'] === 'warehouse') $data['warehouse_id'] = null;

        $branch = Branch::create($data);
        // හදපු කෙනාට ඒ location එක selector එකේ පෙනෙන්න
        $request->user()->branches()->syncWithoutDetaching([$branch->id]);

        return response()->json($branch, 201);
    }

    public function update(Request $request, Branch $location)
    {
        $data = $request->validate($this->rules($request, $location));
        $data['code'] = strtoupper($data['code']);
        if ($data['type'] === 'warehouse') $data['warehouse_id'] = null;

        if ($data['type'] !== $location->type) {
            $used = ProductBatch::where('branch_id', $location->id)->exists()
                || Purchase::where('branch_id', $location->id)->exists()
                || TransferNote::where('from_branch_id', $location->id)->orWhere('to_branch_id', $location->id)->exists();
            abort_if($used, 422, 'Stock හෝ transactions තියෙන location එකක type එක වෙනස් කරන්න බැහැ.');
        }

        $location->update($data);
        return $location;
    }

    private function rules(Request $request, ?Branch $location = null): array
    {
        return [
            'name' => 'required|string|max:100',
            'code' => ['required', 'string', 'max:20', 'alpha_dash', Rule::unique('branches', 'code')->ignore($location?->id)],
            'type' => 'required|in:warehouse,branch',
            'warehouse_id' => [
                'nullable',
                Rule::requiredIf($request->input('type') === 'branch'),
                Rule::exists('branches', 'id')->where('type', 'warehouse'),
            ],
            'phone' => 'nullable|string|max:30',
            'address' => 'nullable|string|max:500',
            'is_active' => 'boolean',
        ];
    }
}
