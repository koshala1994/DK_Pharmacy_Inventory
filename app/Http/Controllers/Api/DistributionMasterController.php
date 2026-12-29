<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DistRoute;
use App\Models\DistVehicle;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class DistributionMasterController extends Controller
{
    public function routes()
    {
        return DistRoute::orderBy('name')->get();
    }

    public function storeRoute(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100|unique:dist_routes,name',
            'notes' => 'nullable|string|max:255',
        ]);
        return response()->json(DistRoute::create($data), 201);
    }

    public function updateRoute(Request $request, DistRoute $distRoute)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('dist_routes', 'name')->ignore($distRoute->id)],
            'notes' => 'nullable|string|max:255',
            'is_active' => 'boolean',
        ]);
        $distRoute->update($data);
        return $distRoute;
    }

    public function vehicles()
    {
        return DistVehicle::orderBy('reg_no')->get();
    }

    public function storeVehicle(Request $request)
    {
        $request->merge(['reg_no' => strtoupper(trim((string) $request->input('reg_no')))]);
        $data = $request->validate([
            'reg_no' => 'required|string|max:30|unique:dist_vehicles,reg_no',
            'driver_name' => 'nullable|string|max:100',
            'phone' => 'nullable|string|max:30',
        ]);
        return response()->json(DistVehicle::create($data), 201);
    }

    public function updateVehicle(Request $request, DistVehicle $distVehicle)
    {
        $request->merge(['reg_no' => strtoupper(trim((string) $request->input('reg_no')))]);
        $data = $request->validate([
            'reg_no' => ['required', 'string', 'max:30', Rule::unique('dist_vehicles', 'reg_no')->ignore($distVehicle->id)],
            'driver_name' => 'nullable|string|max:100',
            'phone' => 'nullable|string|max:30',
            'is_active' => 'boolean',
        ]);
        $distVehicle->update($data);
        return $distVehicle;
    }
}