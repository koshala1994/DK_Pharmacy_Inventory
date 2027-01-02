<?php

use App\Http\Controllers\Api\{
    AuthController, CategoryController, HeldSaleController, InventoryController,
    ItemTransferController, LocationController, NotificationController,
    PermissionTreeController, PosController, PosDraftController, PosTerminalController,
    PrescriptionController, ProductController, PurchaseController, RoleController,
    SaleController, StockOverviewController, StockRequestController, StrengthController,
    SupplierController, TransferController, UserController, CompanyProfileController, 
    StockAdjustmentController, CustomerController, SupportProfileController,
    SupportTicketController, DistributionOrderController, DistributionMasterController,
    AccountController, PayablesController, ExpenseController, DayEndController, AccountReportController,
    StaffController, AttendanceController, AdvanceController, PayrollController
};
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::middleware(['auth:sanctum', 'branch'])->group(function () {

        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        
        // ---- Settings: company profile ----
        Route::get('/settings/company', [CompanyProfileController::class, 'show'])->middleware('permission:settings.company.view');
        Route::put('/settings/company', [CompanyProfileController::class, 'update'])->middleware('permission:settings.company.edit');

        // ---- Support chat (Support site එකට proxy) ----
        Route::get('/support/profile', [SupportProfileController::class, 'show']);
        Route::get('/support/tickets', [SupportTicketController::class, 'index']);
        Route::post('/support/tickets', [SupportTicketController::class, 'store']);
        Route::post('/support/tickets/{ticket}/feedback', [SupportTicketController::class, 'feedback']);
        Route::get('/support/tickets/{ticket}/messages', [SupportTicketController::class, 'messages']);
        Route::post('/support/tickets/{ticket}/messages', [SupportTicketController::class, 'sendMessage']);

        // ---- Permission tree + Roles ----
        Route::get('/permissions/tree', PermissionTreeController::class)
            ->middleware('permission:settings.roles.view|settings.users.create|settings.users.edit');

        Route::get('/roles', [RoleController::class, 'index'])->middleware('permission:settings.roles.view');
        Route::middleware('permission:settings.roles.manage')->group(function () {
            Route::post('/roles', [RoleController::class, 'store']);
            Route::put('/roles/{role}', [RoleController::class, 'update']);
            Route::delete('/roles/{role}', [RoleController::class, 'destroy']);
        });

        // ---- Users ---- (options එක {user} එකට උඩින්)
        Route::get('/users', [UserController::class, 'index'])->middleware('permission:settings.users.view');
        Route::get('/users/options', [UserController::class, 'options'])->middleware('permission:settings.users.view|settings.users.create|settings.users.edit');
        Route::get('/users/{user}', [UserController::class, 'show'])->middleware('permission:settings.users.view');
        Route::post('/users', [UserController::class, 'store'])->middleware('permission:settings.users.create');
        Route::put('/users/{user}', [UserController::class, 'update'])->middleware('permission:settings.users.edit');
        Route::delete('/users/{user}', [UserController::class, 'destroy'])->middleware('permission:settings.users.delete');

        // ---- Categories ----
        Route::get('/categories', [CategoryController::class, 'index'])->middleware('permission:products.category.view|products.product.view');
        Route::post('/categories', [CategoryController::class, 'store'])->middleware('permission:products.category.create');
        Route::put('/categories/{category}', [CategoryController::class, 'update'])->middleware('permission:products.category.edit');
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])->middleware('permission:products.category.delete');

        // ---- Strengths ----
        Route::get('/strengths', [StrengthController::class, 'index'])->middleware('permission:products.product.view|purchases.purchase.create');
        Route::post('/strengths', [StrengthController::class, 'store'])->middleware('permission:products.product.create');
        Route::put('/strengths/{strength}', [StrengthController::class, 'update'])->middleware('permission:products.product.edit');
        Route::delete('/strengths/{strength}', [StrengthController::class, 'destroy'])->middleware('permission:products.product.delete');

        // ---- Products ----
        Route::get('/products', [ProductController::class, 'index'])->middleware('permission:products.product.view|purchases.purchase.create');
        Route::get('/products/{product}', [ProductController::class, 'show'])->middleware('permission:products.product.view');
        Route::post('/products', [ProductController::class, 'store'])->middleware('permission:products.product.create');
        Route::put('/products/{product}', [ProductController::class, 'update'])->middleware('permission:products.product.edit');
        Route::delete('/products/{product}', [ProductController::class, 'destroy'])->middleware('permission:products.product.delete');

        // ---- Suppliers ----
        Route::get('/suppliers', [SupplierController::class, 'index'])->middleware('permission:suppliers.supplier.view|purchases.purchase.create');
        Route::post('/suppliers', [SupplierController::class, 'store'])->middleware('permission:suppliers.supplier.create');
        Route::put('/suppliers/{supplier}', [SupplierController::class, 'update'])->middleware('permission:suppliers.supplier.edit');
        Route::delete('/suppliers/{supplier}', [SupplierController::class, 'destroy'])->middleware('permission:suppliers.supplier.delete');

        // ---- Purchases (GRN) ----
        Route::get('/purchases', [PurchaseController::class, 'index'])->middleware('permission:purchases.purchase.view');
        Route::get('/purchases/{purchase}', [PurchaseController::class, 'show'])->middleware('permission:purchases.purchase.view');
        Route::post('/purchases', [PurchaseController::class, 'store'])->middleware('permission:purchases.purchase.create');

        // ---- Inventory (stock, bin card, stock by product) ----
        Route::get('/inventory/batches', [InventoryController::class, 'batches'])->middleware('permission:inventory.stock.view');
        Route::get('/inventory/bin-card/products', [InventoryController::class, 'binCardProducts'])->middleware('permission:inventory.stock.view');
        Route::get('/inventory/bin-card', [InventoryController::class, 'binCard'])->middleware('permission:inventory.stock.view');
        Route::get('/inventory/products', [StockOverviewController::class, 'index'])->middleware('permission:inventory.stock.view');

        // ---- Stock adjustments ---- (batches {adjustment} එකට උඩින්)
        Route::get('/adjustments', [StockAdjustmentController::class, 'index'])->middleware('permission:inventory.adjustment.view');
        Route::get('/adjustments/batches', [StockAdjustmentController::class, 'batches'])->middleware('permission:inventory.adjustment.create');
        Route::get('/adjustments/{adjustment}', [StockAdjustmentController::class, 'show'])->middleware('permission:inventory.adjustment.view');
        Route::post('/adjustments', [StockAdjustmentController::class, 'store'])->middleware('permission:inventory.adjustment.create');

        // ---- POS ---- (catalog, terminals, draft, held bills)
        Route::get('/pos/products', [PosController::class, 'products'])->middleware('permission:pos.sale.create');
        Route::get('/pos/catalog', [PosController::class, 'catalog'])->middleware('permission:pos.sale.create');
        Route::get('/pos/catalog/version', [PosController::class, 'catalogVersion'])->middleware('permission:pos.sale.create');
        Route::get('/pos/terminals', [PosTerminalController::class, 'forPos'])->middleware('permission:pos.sale.create');
        Route::get('/pos/draft', [PosDraftController::class, 'show'])->middleware('permission:pos.sale.create');
        Route::put('/pos/draft', [PosDraftController::class, 'save'])->middleware('permission:pos.sale.create');
        Route::delete('/pos/draft', [PosDraftController::class, 'clear'])->middleware('permission:pos.sale.create');

        Route::get('/held-sales', [HeldSaleController::class, 'index'])->middleware('permission:pos.sale.hold');
        Route::post('/held-sales', [HeldSaleController::class, 'store'])->middleware('permission:pos.sale.hold');
        Route::delete('/held-sales/{heldSale}', [HeldSaleController::class, 'destroy'])->middleware('permission:pos.sale.hold');

        // ---- POS customers ----
        Route::get('/pos/customers', [CustomerController::class, 'posSearch'])->middleware('permission:pos.sale.create');
        Route::post('/pos/customers', [CustomerController::class, 'posStore'])->middleware('permission:customers.customer.create');

        // ---- Customers ----
        Route::get('/customers', [CustomerController::class, 'index'])->middleware('permission:customers.customer.view');
        Route::post('/customers', [CustomerController::class, 'store'])->middleware('permission:customers.customer.create');
        Route::get('/customers/{customer}', [CustomerController::class, 'show'])->middleware('permission:customers.customer.view');
        Route::get('/customers/{customer}/ledger', [CustomerController::class, 'ledger'])->middleware('permission:customers.customer.view');
        Route::put('/customers/{customer}', [CustomerController::class, 'update'])->middleware('permission:customers.customer.edit');
        Route::delete('/customers/{customer}', [CustomerController::class, 'destroy'])->middleware('permission:customers.customer.delete');
        Route::post('/customers/{customer}/payments', [CustomerController::class, 'payment'])->middleware('permission:customers.payment.receive');
        Route::post('/customers/{customer}/adjust', [CustomerController::class, 'adjust'])->middleware('permission:customers.customer.edit');

        // ---- Prescriptions (AI) ----
        Route::get('/prescriptions', [PrescriptionController::class, 'index'])->middleware('permission:pos.prescription.view|pos.prescription.upload|pos.prescription.verify');
        Route::post('/prescriptions/scan', [PrescriptionController::class, 'scan'])->middleware('permission:pos.prescription.upload');
        Route::get('/prescriptions/{prescription}', [PrescriptionController::class, 'show'])->middleware('permission:pos.prescription.view|pos.prescription.upload|pos.prescription.verify');
        Route::get('/prescriptions/{prescription}/image', [PrescriptionController::class, 'image'])->middleware('permission:pos.prescription.view|pos.prescription.upload|pos.prescription.verify');
        Route::post('/prescriptions/{prescription}/verify', [PrescriptionController::class, 'verify'])->middleware('permission:pos.prescription.verify');
        Route::post('/prescriptions/{prescription}/discard', [PrescriptionController::class, 'discard'])->middleware('permission:pos.prescription.upload|pos.prescription.verify');

        // ---- POS terminals management ----
        Route::get('/terminals', [PosTerminalController::class, 'index'])->middleware('permission:inventory.location.view');
        Route::post('/terminals', [PosTerminalController::class, 'store'])->middleware('permission:inventory.location.create');
        Route::put('/terminals/{terminal}', [PosTerminalController::class, 'update'])->middleware('permission:inventory.location.edit');

        // ---- Sales ----
        Route::get('/sales', [SaleController::class, 'index'])->middleware('permission:pos.sale.view');
        Route::get('/sales/{sale}', [SaleController::class, 'show'])->middleware('permission:pos.sale.view');
        Route::post('/sales', [SaleController::class, 'store'])->middleware('permission:pos.sale.create');
        Route::post('/sales/{sale}/void', [SaleController::class, 'void'])->middleware('permission:pos.sale.void');
        Route::post('/sales/{sale}/return', [SaleController::class, 'returnItems'])->middleware('permission:pos.sale.refund');

        // ---- Locations (warehouses & branches) ----
        Route::get('/locations', [LocationController::class, 'index'])->middleware('permission:inventory.location.view');
        Route::post('/locations', [LocationController::class, 'store'])->middleware('permission:inventory.location.create');
        Route::put('/locations/{location}', [LocationController::class, 'update'])->middleware('permission:inventory.location.edit');

        // ---- TGN (Warehouse → Location) ---- (destinations, available-batches {transfer} එකට උඩින්)
        Route::get('/tgn', [TransferController::class, 'index'])->middleware('permission:inventory.tgn.view');
        Route::get('/tgn/destinations', [TransferController::class, 'destinations'])->middleware('permission:inventory.tgn.create');
        Route::get('/tgn/available-batches', [TransferController::class, 'availableBatches'])->middleware('permission:inventory.tgn.create');
        Route::get('/tgn/{transfer}', [TransferController::class, 'show'])->middleware('permission:inventory.tgn.view');
        Route::post('/tgn', [TransferController::class, 'store'])->middleware('permission:inventory.tgn.create');
        Route::post('/tgn/{transfer}/accept', [TransferController::class, 'accept'])->middleware('permission:inventory.tgn.accept');
        Route::post('/tgn/{transfer}/reject', [TransferController::class, 'reject'])->middleware('permission:inventory.tgn.accept');
        Route::post('/tgn/{transfer}/cancel', [TransferController::class, 'cancel'])->middleware('permission:inventory.tgn.cancel');

        // ---- Item transfers (Showroom ↔ Showroom) ----
        Route::get('/item-transfers', [ItemTransferController::class, 'index'])->middleware('permission:inventory.itemtransfer.view');
        Route::get('/item-transfers/destinations', [ItemTransferController::class, 'destinations'])->middleware('permission:inventory.itemtransfer.create');
        Route::get('/item-transfers/available-batches', [ItemTransferController::class, 'availableBatches'])->middleware('permission:inventory.itemtransfer.create');
        Route::get('/item-transfers/{transfer}', [ItemTransferController::class, 'show'])->middleware('permission:inventory.itemtransfer.view');
        Route::post('/item-transfers', [ItemTransferController::class, 'store'])->middleware('permission:inventory.itemtransfer.create');
        Route::post('/item-transfers/{transfer}/accept', [ItemTransferController::class, 'accept'])->middleware('permission:inventory.itemtransfer.accept');
        Route::post('/item-transfers/{transfer}/reject', [ItemTransferController::class, 'reject'])->middleware('permission:inventory.itemtransfer.accept');
        Route::post('/item-transfers/{transfer}/cancel', [ItemTransferController::class, 'cancel'])->middleware('permission:inventory.itemtransfer.cancel');

        // ---- Stock requests (Showroom ↔ Showroom) ---- (static routes {stockRequest} එකට උඩින්)
        Route::get('/stock-requests/locations', [StockRequestController::class, 'locations'])->middleware('permission:inventory.request.create');
        Route::get('/stock-requests/products', [StockRequestController::class, 'products'])->middleware('permission:inventory.request.create');
        Route::get('/stock-requests/availability', [StockRequestController::class, 'availability'])->middleware('permission:inventory.request.create');
        Route::get('/stock-requests', [StockRequestController::class, 'index'])->middleware('permission:inventory.request.view');
        Route::get('/stock-requests/{stockRequest}', [StockRequestController::class, 'show'])->middleware('permission:inventory.request.view');
        Route::post('/stock-requests', [StockRequestController::class, 'store'])->middleware('permission:inventory.request.create');
        Route::post('/stock-requests/{stockRequest}/fulfil', [StockRequestController::class, 'fulfil'])->middleware('permission:inventory.request.handle');
        Route::post('/stock-requests/{stockRequest}/reject', [StockRequestController::class, 'reject'])->middleware('permission:inventory.request.handle');
        Route::post('/stock-requests/{stockRequest}/cancel', [StockRequestController::class, 'cancel'])->middleware('permission:inventory.request.cancel');

        // ---- Accounts ---- (static routes {account} එකට උඩින්)
        Route::get('/accounts/payables', [PayablesController::class, 'index'])->middleware('permission:accounts.payable.view');
        Route::get('/accounts/payables/suppliers/{supplier}', [PayablesController::class, 'supplier'])->middleware('permission:accounts.payable.view');
        Route::post('/accounts/payables/pay', [PayablesController::class, 'pay'])->middleware('permission:accounts.payable.pay');
        Route::get('/accounts/expense-categories', [ExpenseController::class, 'categories'])->middleware('permission:accounts.expense.view|accounts.expense.create');
        Route::post('/accounts/expense-categories', [ExpenseController::class, 'storeCategory'])->middleware('permission:accounts.expense.create');
        Route::put('/accounts/expense-categories/{expenseCategory}', [ExpenseController::class, 'updateCategory'])->middleware('permission:accounts.expense.create');
        Route::get('/accounts/expenses', [ExpenseController::class, 'index'])->middleware('permission:accounts.expense.view');
        Route::post('/accounts/expenses', [ExpenseController::class, 'store'])->middleware('permission:accounts.expense.create');
        Route::delete('/accounts/expenses/{expense}', [ExpenseController::class, 'destroy'])->middleware('permission:accounts.expense.delete');
        Route::get('/accounts/day-end/preview', [DayEndController::class, 'preview'])->middleware('permission:accounts.dayend.view|accounts.dayend.close');
        Route::post('/accounts/day-end/close', [DayEndController::class, 'close'])->middleware('permission:accounts.dayend.close');
        Route::get('/accounts/day-end', [DayEndController::class, 'index'])->middleware('permission:accounts.dayend.view');
        Route::get('/accounts/day-end/{dayEnd}', [DayEndController::class, 'show'])->middleware('permission:accounts.dayend.view');
        Route::get('/accounts/profit-loss', [AccountReportController::class, 'profitLoss'])->middleware('permission:reports.report.profit');
        Route::get('/accounts', [AccountController::class, 'index'])->middleware('permission:accounts.account.view');
        Route::post('/accounts', [AccountController::class, 'store'])->middleware('permission:accounts.account.manage');
        Route::post('/accounts/transfer', [AccountController::class, 'transfer'])->middleware('permission:accounts.account.manage');
        Route::put('/accounts/{account}', [AccountController::class, 'update'])->middleware('permission:accounts.account.manage');
        Route::get('/accounts/{account}/ledger', [AccountController::class, 'ledger'])->middleware('permission:accounts.account.view');
        Route::post('/accounts/{account}/entry', [AccountController::class, 'entry'])->middleware('permission:accounts.account.manage');

        // ---- HR ----
        Route::get('/hr/staff', [StaffController::class, 'index'])->middleware('permission:hr.staff.view');
        Route::post('/hr/staff', [StaffController::class, 'store'])->middleware('permission:hr.staff.manage');
        Route::get('/hr/staff/{employee}', [StaffController::class, 'show'])->middleware('permission:hr.staff.view');
        Route::put('/hr/staff/{employee}', [StaffController::class, 'update'])->middleware('permission:hr.staff.manage');
        Route::get('/hr/attendance', [AttendanceController::class, 'sheet'])->middleware('permission:hr.attendance.view');
        Route::get('/hr/attendance/summary', [AttendanceController::class, 'summary'])->middleware('permission:hr.attendance.view');
        Route::post('/hr/attendance', [AttendanceController::class, 'save'])->middleware('permission:hr.attendance.mark');
        Route::get('/hr/advances', [AdvanceController::class, 'index'])->middleware('permission:hr.advance.view');
        Route::post('/hr/advances', [AdvanceController::class, 'store'])->middleware('permission:hr.advance.manage');
        Route::post('/hr/advances/{staffAdvance}/cancel', [AdvanceController::class, 'cancel'])->middleware('permission:hr.advance.manage');
        Route::get('/hr/payroll', [PayrollController::class, 'index'])->middleware('permission:hr.payroll.view');
        Route::post('/hr/payroll/generate', [PayrollController::class, 'generate'])->middleware('permission:hr.payroll.prepare');
        Route::get('/hr/payroll/{payrollRun}', [PayrollController::class, 'show'])->middleware('permission:hr.payroll.view');
        Route::put('/hr/payroll/{payrollRun}/lines/{payrollLine}', [PayrollController::class, 'updateLine'])->middleware('permission:hr.payroll.prepare');
        Route::post('/hr/payroll/{payrollRun}/finalize', [PayrollController::class, 'finalize'])->middleware('permission:hr.payroll.prepare');
        Route::post('/hr/payroll/{payrollRun}/pay', [PayrollController::class, 'pay'])->middleware('permission:hr.payroll.pay');
        Route::post('/hr/payroll/{payrollRun}/remit', [PayrollController::class, 'remit'])->middleware('permission:hr.payroll.pay');
        Route::delete('/hr/payroll/{payrollRun}', [PayrollController::class, 'destroy'])->middleware('permission:hr.payroll.prepare');

        // ---- Notifications ---- (read-all {notification} එකට උඩින්)
        Route::get('/notifications', [NotificationController::class, 'index']);
        Route::post('/notifications/read-all', [NotificationController::class, 'readAll']);
        Route::post('/notifications/{notification}/read', [NotificationController::class, 'read']);

        // ---- Distribution ----
        Route::get('/distribution/products', [DistributionOrderController::class, 'products'])->middleware('permission:distribution.order.create');
        Route::get('/distribution/customers', [DistributionOrderController::class, 'customers'])->middleware('permission:distribution.order.create');
        Route::get('/distribution/routes', [DistributionMasterController::class, 'routes'])->middleware('permission:distribution.order.view');
        Route::post('/distribution/routes', [DistributionMasterController::class, 'storeRoute'])->middleware('permission:distribution.master.manage');
        Route::put('/distribution/routes/{distRoute}', [DistributionMasterController::class, 'updateRoute'])->middleware('permission:distribution.master.manage');
        Route::get('/distribution/vehicles', [DistributionMasterController::class, 'vehicles'])->middleware('permission:distribution.order.view');
        Route::post('/distribution/vehicles', [DistributionMasterController::class, 'storeVehicle'])->middleware('permission:distribution.master.manage');
        Route::put('/distribution/vehicles/{distVehicle}', [DistributionMasterController::class, 'updateVehicle'])->middleware('permission:distribution.master.manage');
        Route::get('/distribution/orders', [DistributionOrderController::class, 'index'])->middleware('permission:distribution.order.view');
        Route::post('/distribution/orders', [DistributionOrderController::class, 'store'])->middleware('permission:distribution.order.create');
        Route::get('/distribution/orders/{distOrder}', [DistributionOrderController::class, 'show'])->middleware('permission:distribution.order.view');
        Route::put('/distribution/orders/{distOrder}', [DistributionOrderController::class, 'update'])->middleware('permission:distribution.order.create');
        Route::post('/distribution/orders/{distOrder}/dispatch', [DistributionOrderController::class, 'dispatchOrder'])->middleware('permission:distribution.order.dispatch');
        Route::post('/distribution/orders/{distOrder}/deliver', [DistributionOrderController::class, 'deliver'])->middleware('permission:distribution.order.deliver');
        Route::post('/distribution/orders/{distOrder}/return', [DistributionOrderController::class, 'returnOrder'])->middleware('permission:distribution.order.dispatch');
        Route::post('/distribution/orders/{distOrder}/cancel', [DistributionOrderController::class, 'cancel'])->middleware('permission:distribution.order.cancel');
    });
});