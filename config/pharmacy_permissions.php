<?php

return [
    'dashboard' => ['label' => 'Dashboard', 'groups' => [
        'view' => ['label' => 'Dashboard', 'actions' => [
            'view' => 'View dashboard',
            'profit' => 'See profit figures',
        ]],
    ]],

    'pos' => ['label' => 'POS', 'groups' => [
        'sale' => ['label' => 'Sales', 'actions' => [
            'create' => 'Create sale',
            'view' => 'View sales history',
            'hold' => 'Hold / resume sale',
            'discount' => 'Apply discount',
            'price_edit' => 'Edit price at POS',
            'refund' => 'Refund / return',
            'void' => 'Void sale',
        ]],
        'prescription' => ['label' => 'Prescription (AI)', 'actions' => [
            'upload' => 'Upload prescription',
            'verify' => 'Verify AI result',
            'view' => 'View prescription images',
        ]],
    ]],

    'products' => ['label' => 'Products', 'groups' => [
        'product' => ['label' => 'Products', 'actions' => [
            'view' => 'View', 'create' => 'Create', 'edit' => 'Edit',
            'delete' => 'Delete', 'price_edit' => 'Change selling price',
            'import' => 'Import / export',
        ]],
        'category' => ['label' => 'Categories', 'actions' => [
            'view' => 'View', 'create' => 'Create', 'edit' => 'Edit', 'delete' => 'Delete',
        ]],
    ]],

    'purchases' => ['label' => 'Purchases', 'groups' => [
        'purchase' => ['label' => 'Purchase orders / GRN', 'actions' => [
            'view' => 'View', 'create' => 'Create', 'edit' => 'Edit',
            'approve' => 'Approve', 'delete' => 'Delete',
        ]],
    ]],
    'inventory' => ['label' => 'Inventory', 'groups' => [
    'stock' => ['label' => 'Stock', 'actions' => [
        'view' => 'View stock', 'adjust' => 'Adjust stock', 'transfer' => 'Transfer between warehouses',
        ]],
        'location' => ['label' => 'Warehouses & Locations', 'actions' => [
            'view' => 'View', 'create' => 'Create', 'edit' => 'Edit',
        ]],
        'tgn' => ['label' => 'Transfer notes (TGN) · Warehouse', 'actions' => [
            'view' => 'View', 'create' => 'Issue TGN', 'accept' => 'Accept / reject TGN', 'cancel' => 'Cancel TGN',
        ]],
        'itemtransfer' => ['label' => 'Item transfers · between showrooms', 'actions' => [
            'view' => 'View', 'create' => 'Issue item transfer', 'accept' => 'Accept / reject item transfer', 'cancel' => 'Cancel item transfer',
        ]],
        'request' => ['label' => 'Stock requests', 'actions' => [
            'view' => 'View requests',
            'create' => 'Create request',
            'handle' => 'Accept / send / reject incoming requests',
            'cancel' => 'Cancel own request',
        ]],
    ]],
    'customers' => ['label' => 'Customers', 'groups' => [
        'customer' => ['label' => 'Customers', 'actions' => [
            'view' => 'View', 'create' => 'Create', 'edit' => 'Edit', 'delete' => 'Delete',
        ]],
    ]],

    'suppliers' => ['label' => 'Suppliers', 'groups' => [
        'supplier' => ['label' => 'Suppliers', 'actions' => [
            'view' => 'View', 'create' => 'Create', 'edit' => 'Edit', 'delete' => 'Delete',
        ]],
    ]],

    'accounts' => ['label' => 'Accounts & Expenses', 'groups' => [
        'account' => ['label' => 'Cash & Bank accounts', 'actions' => ['view' => 'View', 'manage' => 'Manage (create, deposit, withdraw, transfer)']],
        'payable' => ['label' => 'Supplier payables', 'actions' => ['view' => 'View', 'pay' => 'Pay suppliers']],
        'expense' => ['label' => 'Expenses', 'actions' => ['view' => 'View', 'create' => 'Create', 'delete' => 'Delete']],
        'dayend' => ['label' => 'Day end (cash up)', 'actions' => ['view' => 'View', 'close' => 'Close day / shift']],
    ]],

    'hr' => ['label' => 'HR', 'groups' => [
        'staff' => ['label' => 'Staff', 'actions' => ['view' => 'View', 'manage' => 'Manage (add, edit, resign)']],
        'attendance' => ['label' => 'Attendance', 'actions' => ['view' => 'View', 'mark' => 'Mark attendance']],
        'advance' => ['label' => 'Salary advances', 'actions' => ['view' => 'View', 'manage' => 'Issue / cancel advances']],
        'payroll' => ['label' => 'Payroll', 'actions' => ['view' => 'View', 'prepare' => 'Generate / edit / finalize', 'pay' => 'Pay salaries & EPF/ETF']],
    ]],

    'reports' => ['label' => 'Reports', 'groups' => [
        'report' => ['label' => 'Reports', 'actions' => [
            'sales' => 'Sales report', 'profit' => 'Profit report',
            'stock' => 'Stock report', 'expiry' => 'Expiry report', 'export' => 'Export',
        ]],
    ]],

    'settings' => ['label' => 'Settings', 'groups' => [
        'users' => ['label' => 'Users', 'actions' => [
            'view' => 'View', 'create' => 'Create', 'edit' => 'Edit', 'delete' => 'Delete',
        ]],
        'roles' => ['label' => 'Roles & Permissions', 'actions' => [
            'view' => 'View', 'manage' => 'Create / edit / delete roles',
        ]],
        'general' => ['label' => 'General settings', 'actions' => ['view' => 'View', 'edit' => 'Edit']],
        'backup' => ['label' => 'Backup', 'actions' => ['run' => 'Run / download backup']],
    ]],
];