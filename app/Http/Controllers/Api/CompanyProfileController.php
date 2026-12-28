<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;

class CompanyProfileController extends Controller
{
    public function show()
    {
        return Company::first() ?? ['name' => '', 'contact_no' => '', 'email' => '', 'address' => ''];
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:150',
            'contact_no' => 'required|string|max:30',
            'email' => 'nullable|email|max:150',
            'address' => 'nullable|string|max:255',
        ]);

        $company = Company::first();
        if ($company) {
            $company->update($data);
        } else {
            $company = Company::create($data);
        }

        return $company->fresh();
    }
}