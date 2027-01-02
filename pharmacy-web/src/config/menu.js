import {
  LayoutDashboard, ShoppingCart, Package, Truck, BarChart3, Boxes, Warehouse,
  Users, Building2, Share2, Wallet, Receipt, UserCog, FileText, Settings,
} from 'lucide-react'

export const menu = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, perm: 'dashboard.view.view' },
  { label: 'POS', path: '/pos', icon: ShoppingCart, perm: 'pos.sale.create' },
  { label: 'Products', icon: Package, perm: 'products.product.view', children: [
    { label: 'All Products', path: '/products', perm: 'products.product.view' },
    { label: 'Categories', path: '/products/categories', perm: 'products.category.view' },
    { label: 'Strengths', path: '/products/strengths', perm: 'products.product.view' },
  ]},
  { label: 'Purchases', icon: Truck, perm: 'purchases.purchase.view', children: [
    { label: 'Purchase Orders (GRN)', path: '/purchases', perm: 'purchases.purchase.view' },
    { label: 'New Purchase', path: '/purchases/new', perm: 'purchases.purchase.create' },
  ]},
    { label: 'Sales', icon: BarChart3, perm: ['pos.sale.view', 'pos.prescription.view'], children: [
    { label: 'Sales History', path: '/sales', perm: 'pos.sale.view' },
    { label: 'Prescriptions', path: '/prescriptions', perm: 'pos.prescription.view' },
  ]},
  { label: 'Inventory', icon: Boxes, perm: ['inventory.stock.view', 'inventory.itemtransfer.view', 'inventory.request.view'], children: [
    { label: 'Stock', path: '/inventory', perm: 'inventory.stock.view' },
    { label: 'Stock by Product', path: '/inventory/products', perm: 'inventory.stock.view' },
    { label: 'Stock Adjustments', path: '/inventory/adjustments', perm: 'inventory.adjustment.view' },
    { label: 'Bin Card', path: '/inventory/bin-card', perm: 'inventory.stock.view' },
    { label: 'Stock Requests', path: '/requests', perm: 'inventory.request.view' },
    { label: 'New Request', path: '/requests/new', perm: 'inventory.request.create' },
    { label: 'Item Transfers', path: '/item-transfers', perm: 'inventory.itemtransfer.view' },
    { label: 'New Item Transfer', path: '/item-transfers/new', perm: 'inventory.itemtransfer.create' },
  ]},
  { label: 'Warehouses', icon: Warehouse, perm: ['inventory.location.view', 'inventory.tgn.view'], children: [
    { label: 'Locations', path: '/warehouses/locations', perm: 'inventory.location.view' },
    { label: 'POS Terminals', path: '/warehouses/terminals', perm: 'inventory.location.view' },
    { label: 'Transfer Notes (TGN)', path: '/warehouses/tgn', perm: 'inventory.tgn.view' },
    { label: 'New TGN', path: '/warehouses/tgn/new', perm: 'inventory.tgn.create' },
  ]},
  { label: 'Customers', icon: Users, path: '/customers', perm: 'customers.customer.view' },
  { label: 'Suppliers', icon: Building2, path: '/suppliers', perm: 'suppliers.supplier.view' },
    { label: 'Distribution', icon: Truck, perm: 'distribution.order.view', children: [
    { label: 'Orders', path: '/distribution/orders', perm: 'distribution.order.view' },
    { label: 'Routes & Vehicles', path: '/distribution/masters', perm: 'distribution.order.view' },
  ]},
    { label: 'Accounts', icon: Wallet, perm: ['accounts.account.view', 'accounts.payable.view', 'accounts.dayend.view', 'reports.report.profit'], children: [
    { label: 'Cash & Bank', path: '/accounts', perm: 'accounts.account.view' },
    { label: 'Supplier Payables', path: '/accounts/payables', perm: 'accounts.payable.view' },
    { label: 'Day End', path: '/accounts/day-end', perm: 'accounts.dayend.view' },
    { label: 'Profit & Loss', path: '/accounts/profit-loss', perm: 'reports.report.profit' },
  ]},
  { label: 'Expenses', icon: Receipt, path: '/expenses', perm: 'accounts.expense.view' },
  { label: 'HR', icon: UserCog, perm: ['hr.staff.view', 'hr.attendance.view', 'hr.advance.view', 'hr.payroll.view'], children: [
    { label: 'Staff', path: '/hr/staff', perm: 'hr.staff.view' },
    { label: 'Attendance', path: '/hr/attendance', perm: 'hr.attendance.view' },
    { label: 'Salary Advances', path: '/hr/advances', perm: 'hr.advance.view' },
    { label: 'Payroll', path: '/hr/payroll', perm: 'hr.payroll.view' },
  ]},
  { label: 'Reports', icon: FileText, path: '/reports', perm: ['reports.report.sales', 'reports.report.stock', 'reports.report.expiry', 'reports.report.profit'] },
  { label: 'Settings', icon: Settings, perm: ['settings.users.view', 'settings.roles.view', 'settings.general.view'], children: [
    { label: 'Users', path: '/settings/users', perm: 'settings.users.view' },
    { label: 'Roles & Permissions', path: '/settings/roles', perm: 'settings.roles.view' },
    { label: 'General', path: '/settings/general', perm: 'settings.general.view' },
    { label: 'Company Profile', path: '/settings/company', perm: 'settings.company.view' },
  ]},
]