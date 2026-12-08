import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Catalog from './pages/Catalog.jsx';
import StockOverview from './pages/StockOverview.jsx';
import StockProduct from './pages/StockProduct.jsx';
import StockAdjustments from './pages/StockAdjustments.jsx';
import StockValuationPage from './pages/StockValuationPage.jsx';
import StockAlertsPage from './pages/StockAlertsPage.jsx';
import POS from './pages/POS.jsx';
import Sales from './pages/Sales.jsx';
import Purchases from './pages/Purchases.jsx';
import Customers from './pages/Customers.jsx';
import Suppliers from './pages/Suppliers.jsx';
import Expenses from './pages/Expenses.jsx';
import Reports from './pages/Reports.jsx';
import Returns from './pages/Returns.jsx';
import Settings from './pages/Settings.jsx';
import Workers from './pages/Workers.jsx';

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center gap-2 bg-[#f5f5f6] text-neutral-500">
      <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-sm shadow-sm">
        <LoaderCircle size={18} className="animate-spin text-[#800020]" />
        Loading...
      </span>
    </div>
  );
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <GuestRoute>
                <Login />
              </GuestRoute>
            }
          />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="products" element={<Products />} />
              <Route path="catalog" element={<Catalog />} />
              <Route path="categories" element={<Navigate to="/catalog" replace />} />
              <Route path="brands" element={<Navigate to="/catalog" replace />} />
              <Route path="units" element={<Navigate to="/catalog" replace />} />
              <Route path="stock" element={<StockOverview />} />
              <Route path="stock/product/:id" element={<StockProduct />} />
              <Route path="stock/movements" element={<StockAdjustments />} />
              <Route path="stock/valuation" element={<StockValuationPage />} />
              <Route path="stock/alerts" element={<StockAlertsPage />} />
              <Route path="pos" element={<POS />} />
              <Route path="sales" element={<Sales />} />
              <Route path="purchases" element={<Purchases />} />
              <Route path="customers" element={<Customers />} />
              <Route path="suppliers" element={<Suppliers />} />
              <Route path="expenses" element={<Expenses />} />
              <Route path="reports" element={<Reports />} />
              <Route path="returns" element={<Returns />} />
              <Route path="workers" element={<Workers />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
