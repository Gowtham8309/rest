import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Dashboard from './Dashboard';
import FloorPlan from './FloorPlan';
import TableOrder from './TableOrder';
import KitchenDisplay from './KitchenDisplay';
import Invoices from './Invoices';
import UnpaidBills from './UnpaidBills';
import Inventory from './Inventory';
import Reports from './Reports';
import MenuManagement from './MenuManagement';
import DiscountsCoupons from './DiscountsCoupons';
import AIChatbot from './AIChatbot';
import VendorsPO from './VendorsPO';
import StockMovements from './StockMovements';
import LowStockAlerts from './LowStockAlerts';
import InvoiceRegister from './InvoiceRegister';
import ItemSales from './ItemSales';
import RolesPermissions from './RolesPermissions';

export default function Index() {
  const { profile, user, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <h1 className="text-xl font-semibold">Could not load your profile</h1>
          <p className="text-muted-foreground">Please sign in again to continue.</p>
          <Button onClick={() => signOut()}>Sign out</Button>
        </div>
      </div>
    );
  }

  return (
    <MainLayout
      role={profile.role}
      onRoleChange={() => {}}
      onSignOut={signOut}
      userName={profile.full_name || profile.email}
    >
      <Routes>
        <Route path="/" element={<Dashboard role={profile.role} />} />
        <Route path="/floor" element={<FloorPlan />} />
        <Route path="/table/:tableId" element={<TableOrder />} />
        <Route path="/kitchen" element={<KitchenDisplay />} />
        <Route
          path="/invoices"
          element={['cashier', 'manager', 'admin'].includes(profile.role) ? <Invoices /> : <Navigate to="/" replace />}
        />
        <Route
          path="/unpaid"
          element={['cashier', 'manager', 'admin'].includes(profile.role) ? <UnpaidBills /> : <Navigate to="/" replace />}
        />
        <Route path="/inventory" element={<Inventory />} />
        <Route path="/inventory/movements" element={<StockMovements />} />
        <Route path="/inventory/vendors" element={<VendorsPO />} />
        <Route path="/inventory/alerts" element={<LowStockAlerts />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/reports/invoices" element={<InvoiceRegister />} />
        <Route path="/reports/items" element={<ItemSales />} />
        <Route path="/admin/menu" element={<MenuManagement />} />
        <Route
          path="/admin/users"
          element={profile.role === 'admin' ? <RolesPermissions /> : <Navigate to="/" replace />}
        />
        <Route
          path="/admin/discounts"
          element={profile.role === 'admin' ? <DiscountsCoupons /> : <Navigate to="/" replace />}
        />
        <Route
          path="/chatbot"
          element={profile.role === 'waiter' ? <Navigate to="/" replace /> : <AIChatbot />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MainLayout>
  );
}
