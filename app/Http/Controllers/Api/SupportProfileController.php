<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Company;
use Illuminate\Http\Request;

class SupportProfileController extends Controller
{
    public function show(Request $request)
    {
        $company = Company::first();

        if (!$company) {
            return response()->json(['message' => 'Settings eke company details add karala nehe'], 404);
        }

        // Admin ට හැම active location එකක්ම, අනිත් අයට තමන්ට assign කරපු ඒවා
        $user = $request->user();
        $q = Branch::where('is_active', true);
        if (!$user->hasRole('Admin')) {
            $q->whereIn('id', $user->branches()->pluck('branches.id'));
        }

        return [
            'company' => $company->name,
            'contact' => $company->contact_no,
            'locations' => $q->orderBy('name')->get(['id', 'name', 'address']),
        ];
    }
}