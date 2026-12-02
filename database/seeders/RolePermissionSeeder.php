<?php
namespace Database\Seeders;

use App\Models\Branch;
use App\Models\User;
use App\Support\PermissionTree;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $all = PermissionTree::all();
        foreach ($all as $name) {
            Permission::findOrCreate($name, 'web');
        }

        Role::findOrCreate('Admin', 'web')->syncPermissions($all);

        Role::findOrCreate('Manager', 'web')->syncPermissions(
            collect($all)->reject(fn ($p) => str_starts_with($p, 'settings.roles'))->all()
        );

        Role::findOrCreate('Pharmacist', 'web')->syncPermissions([
            'dashboard.view.view',
            'pos.sale.create', 'pos.sale.hold', 'pos.sale.discount',
            'pos.prescription.upload', 'pos.prescription.verify', 'pos.prescription.view',
            'products.product.view', 'inventory.stock.view',
            'customers.customer.view', 'customers.customer.create',
        ]);

        Role::findOrCreate('Cashier', 'web')->syncPermissions([
            'pos.sale.create', 'pos.sale.hold',
            'products.product.view', 'customers.customer.view', 'customers.customer.create',
        ]);

        $branch = Branch::firstOrCreate(['code' => 'MAIN'], ['name' => 'Main Branch']);

        $user = User::firstOrCreate(
            ['email' => 'koshala@dkpharmacy.lk'],
            ['name' => 'Koshala Viraj', 'password' => 'koshala@123', 'default_branch_id' => $branch->id]
        );
        $user->branches()->syncWithoutDetaching([$branch->id]);
        $user->assignRole('Admin');
    }
}