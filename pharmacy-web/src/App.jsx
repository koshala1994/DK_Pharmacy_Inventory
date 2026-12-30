import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './store/auth'
import ProtectedRoute from './components/ProtectedRoute'
import AppLayout from './components/layout/AppLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import POS from './pages/POS'
import Placeholder from './pages/Placeholder'
import Roles from './pages/settings/Roles'
import Users from './pages/settings/Users'
import Products from './pages/products/Products'
import Categories from './pages/products/Categories'
import Strengths from './pages/products/Strengths'
import Suppliers from './pages/suppliers/Suppliers'
import Purchases from './pages/purchases/Purchases'
import NewPurchase from './pages/purchases/NewPurchase'
import Stock from './pages/inventory/Stock'
import BinCard from './pages/inventory/BinCard'
import ItemTransfers from './pages/inventory/ItemTransfers'
import NewItemTransfer from './pages/inventory/NewItemTransfer'
import Sales from './pages/sales/Sales'
import Locations from './pages/warehouses/Locations'
import Transfers from './pages/warehouses/Transfers'
import NewTransfer from './pages/warehouses/NewTransfer'
import Requests from './pages/requests/Requests'
import NewRequest from './pages/requests/NewRequest'
import Terminals from './pages/warehouses/Terminals'
import Festive from './components/Festive'
import StockOverview from './pages/inventory/StockOverview'
import Prescriptions from './pages/sales/Prescriptions'
import Adjustments from './pages/inventory/Adjustments'
import NewAdjustment from './pages/inventory/NewAdjustment'
import Customers from './pages/customers/Customers'
import CustomerDetail from './pages/customers/CustomerDetail'
import CompanyProfile from './pages/settings/CompanyProfile'
import DistOrders from './pages/distribution/Orders'
import DistOrderForm from './pages/distribution/OrderForm'
import DistMasters from './pages/distribution/Masters'
import AccAccounts from './pages/accounts/Accounts'
import AccPayables from './pages/accounts/Payables'
import AccExpenses from './pages/accounts/Expenses'
import AccDayEnd from './pages/accounts/DayEnd'
import AccProfitLoss from './pages/accounts/ProfitLoss'

// permission එක තියෙනවා නම් විතරක් page එක
const guarded = (perm, path, element) => (
  <Route key={path} element={<ProtectedRoute permission={perm} />}>
    <Route path={path} element={element} />
  </Route>
)

function Home() {
  const can = useAuth((s) => s.can)
  if (can('dashboard.view.view')) return <Dashboard />
  if (can('pos.sale.create')) return <Navigate to="/pos" replace />
  return <Placeholder title="Welcome" />
}

export default function App() {
  const fetchMe = useAuth((s) => s.fetchMe)
  useEffect(() => { fetchMe() }, [])

  const P = (title) => <Placeholder title={title} />

  return (

    <BrowserRouter>
    <Festive />
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />

            {guarded('pos.sale.create', '/pos', <POS />)}
            {guarded('pos.sale.view', '/sales', <Sales />)}
            {guarded('pos.prescription.view', '/prescriptions', <Prescriptions />)}

            {guarded('products.product.view', '/products', <Products />)}
            {guarded('products.category.view', '/products/categories', <Categories />)}
            {guarded('products.product.view', '/products/strengths', <Strengths />)}

            {guarded('suppliers.supplier.view', '/suppliers', <Suppliers />)}
            {guarded('purchases.purchase.view', '/purchases', <Purchases />)}
            {guarded('purchases.purchase.create', '/purchases/new', <NewPurchase />)}

            {guarded('inventory.stock.view', '/inventory', <Stock />)}
            {guarded('inventory.stock.view', '/inventory/bin-card', <BinCard />)}
            {guarded('inventory.stock.view', '/inventory/products', <StockOverview />)}

            {guarded('inventory.itemtransfer.view', '/item-transfers', <ItemTransfers />)}
            {guarded('inventory.itemtransfer.create', '/item-transfers/new', <NewItemTransfer />)}

            {guarded('inventory.location.view', '/warehouses/locations', <Locations />)}
            {guarded('inventory.location.view', '/warehouses/terminals', <Terminals />)}
            {guarded('inventory.tgn.view', '/warehouses/tgn', <Transfers />)}
            {guarded('inventory.tgn.create', '/warehouses/tgn/new', <NewTransfer />)}

            {guarded('inventory.request.view', '/requests', <Requests />)}
            {guarded('inventory.request.create', '/requests/new', <NewRequest />)}
            {guarded('inventory.adjustment.view', '/inventory/adjustments', <Adjustments />)}
            {guarded('inventory.adjustment.create', '/inventory/adjustments/new', <NewAdjustment />)}

            {guarded('customers.customer.view', '/customers', <Customers />)}
            {guarded('customers.customer.view', '/customers/:id', <CustomerDetail />)}

            {guarded('settings.users.view', '/settings/users', <Users />)}
            {guarded('settings.roles.view', '/settings/roles', <Roles />)}
            {guarded('settings.company.view', '/settings/company', <CompanyProfile />)}

            {guarded('distribution.order.view', '/distribution/orders', <DistOrders />)}
            {guarded('distribution.order.create', '/distribution/orders/new', <DistOrderForm />)}
            {guarded('distribution.order.create', '/distribution/orders/:id/edit', <DistOrderForm />)}
            {guarded('distribution.order.view', '/distribution/masters', <DistMasters />)}

            {guarded('accounts.account.view', '/accounts', <AccAccounts />)}
            {guarded('accounts.payable.view', '/accounts/payables', <AccPayables />)}
            {guarded('accounts.expense.view', '/accounts/expenses', <AccExpenses />)}
            {guarded('accounts.dayend.view', '/accounts/day-end', <AccDayEnd />)}
            {guarded('reports.report.profit', '/accounts/profit-loss', <AccProfitLoss />)}

            {/* තාම හදලා නැති pages */}
            <Route path="/customers" element={P('Customers')} />
            <Route path="/distribution" element={P('Distribution')} />
            <Route path="/accounts" element={P('Accounts')} />
            <Route path="/expenses" element={P('Expenses')} />
            <Route path="/hr" element={P('HR')} />
            <Route path="/reports" element={P('Reports')} />
            <Route path="/settings/general" element={P('General settings')} />
            <Route path="/inventory/adjustments" element={P('Stock Adjustments')} />
            <Route path="*" element={P('Page not found')} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}