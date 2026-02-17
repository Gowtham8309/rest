import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  UtensilsCrossed, 
  ChefHat, 
  Receipt, 
  Package, 
  BarChart3, 
  Settings, 
  Bot,
  Users,
  LogOut,
  ChevronDown,
  CircleDollarSign,
  FileText,
  AlertTriangle,
  Truck,
  ClipboardList
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { UserRole } from '@/types/restaurant';

interface SidebarProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  onSignOut?: () => void;
  userName?: string | null;
}

const roleColors: Record<UserRole, string> = {
  waiter: 'bg-info',
  cashier: 'bg-success',
  manager: 'bg-warning',
  admin: 'bg-primary',
};

export function Sidebar({ role, onRoleChange, onSignOut, userName }: SidebarProps) {
  const location = useLocation();
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['waiter', 'cashier', 'manager', 'admin'] },
    { path: '/floor', icon: UtensilsCrossed, label: 'Floor & Tables', roles: ['waiter', 'manager', 'admin'] },
    { path: '/kitchen', icon: ChefHat, label: 'Kitchen Display', roles: ['waiter', 'manager', 'admin'] },
    { path: '/invoices', icon: Receipt, label: 'Invoices', roles: ['cashier', 'manager', 'admin'] },
    { path: '/unpaid', icon: CircleDollarSign, label: 'Unpaid Bills', roles: ['cashier', 'manager', 'admin'] },
  ];

  const inventoryItems = [
    { path: '/inventory', icon: Package, label: 'Stock Overview', roles: ['manager', 'admin'] },
    { path: '/inventory/movements', icon: ClipboardList, label: 'Stock Movements', roles: ['manager', 'admin'] },
    { path: '/inventory/vendors', icon: Truck, label: 'Vendors & PO', roles: ['manager', 'admin'] },
    { path: '/inventory/alerts', icon: AlertTriangle, label: 'Low Stock Alerts', roles: ['manager', 'admin'] },
  ];

  const reportItems = [
    { path: '/reports', icon: BarChart3, label: 'Sales Dashboard', roles: ['manager', 'admin'] },
    { path: '/reports/invoices', icon: FileText, label: 'Invoice Register', roles: ['manager', 'admin'] },
    { path: '/reports/items', icon: UtensilsCrossed, label: 'Item Sales', roles: ['manager', 'admin'] },
  ];

  const adminItems = [
    { path: '/admin/menu', icon: UtensilsCrossed, label: 'Menu Management', roles: ['admin', 'manager'] },
    { path: '/admin/users', icon: Users, label: 'Roles & Permissions', roles: ['admin'] },
    { path: '/admin/discounts', icon: CircleDollarSign, label: 'Discounts & Coupons', roles: ['admin'] },
  ];

  const roles: UserRole[] = ['waiter', 'cashier', 'manager', 'admin'];

  const aiVisibleRoles: UserRole[] = ['cashier', 'manager', 'admin'];

  return (
    <aside className="w-64 bg-sidebar h-screen flex flex-col fixed left-0 top-0 z-50">
      {/* Logo */}
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-2xl font-display font-bold text-sidebar-foreground">
          <span className="text-primary">Savory</span> POS
        </h1>
        <p className="text-xs text-sidebar-foreground/50 mt-1">Restaurant Management</p>
      </div>

      {/* Role Selector */}
      <div className="px-4 py-3 border-b border-sidebar-border">
        <p className="text-xs text-sidebar-foreground/50 mb-2">Current Role</p>
        <div className="flex gap-1">
          {roles.map((r) => (
            <button
              key={r}
              onClick={() => onRoleChange(r)}
              className={cn(
                'flex-1 py-1.5 text-xs rounded-md capitalize transition-all',
                role === r 
                  ? `${roleColors[r]} text-white shadow-md` 
                  : 'bg-sidebar-accent text-sidebar-foreground/70 hover:text-sidebar-foreground'
              )}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-1">
        {navItems
          .filter(item => item.roles.includes(role))
          .map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={cn('sidebar-link', isActive(item.path) && 'sidebar-link-active')}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          ))}

        {/* Inventory Submenu */}
        {['manager', 'admin'].includes(role) && (
          <div className="pt-2">
            <button
              onClick={() => setInventoryOpen(!inventoryOpen)}
              className="sidebar-link w-full justify-between"
            >
              <div className="flex items-center gap-3">
                <Package className="w-5 h-5" />
                <span>Inventory</span>
              </div>
              <ChevronDown className={cn('w-4 h-4 transition-transform', inventoryOpen && 'rotate-180')} />
            </button>
            {inventoryOpen && (
              <div className="ml-4 mt-1 space-y-1 animate-fade-in">
                {inventoryItems
                  .filter(item => item.roles.includes(role))
                  .map(item => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={cn('sidebar-link text-sm', isActive(item.path) && 'sidebar-link-active')}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Reports Submenu */}
        {['manager', 'admin'].includes(role) && (
          <div>
            <button
              onClick={() => setReportsOpen(!reportsOpen)}
              className="sidebar-link w-full justify-between"
            >
              <div className="flex items-center gap-3">
                <BarChart3 className="w-5 h-5" />
                <span>Reports</span>
              </div>
              <ChevronDown className={cn('w-4 h-4 transition-transform', reportsOpen && 'rotate-180')} />
            </button>
            {reportsOpen && (
              <div className="ml-4 mt-1 space-y-1 animate-fade-in">
                {reportItems
                  .filter(item => item.roles.includes(role))
                  .map(item => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={cn('sidebar-link text-sm', isActive(item.path) && 'sidebar-link-active')}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Admin/Manager Submenu */}
        {['admin', 'manager'].includes(role) && (
          <div>
            <button
              onClick={() => setAdminOpen(!adminOpen)}
              className="sidebar-link w-full justify-between"
            >
              <div className="flex items-center gap-3">
                <Settings className="w-5 h-5" />
                <span>{role === 'manager' ? 'Management' : 'Admin'}</span>
              </div>
              <ChevronDown className={cn('w-4 h-4 transition-transform', adminOpen && 'rotate-180')} />
            </button>
            {adminOpen && (
              <div className="ml-4 mt-1 space-y-1 animate-fade-in">
                {adminItems
                  .filter(item => item.roles.includes(role))
                  .map(item => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn('sidebar-link text-sm', isActive(item.path) && 'sidebar-link-active')}
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* AI Chatbot */}
        {aiVisibleRoles.includes(role) && (
          <div className="pt-4 border-t border-sidebar-border mt-4">
            <Link
              to="/chatbot"
              className={cn('sidebar-link', isActive('/chatbot') && 'sidebar-link-active')}
            >
              <Bot className="w-5 h-5" />
              <span>AI Assistant</span>
            </Link>
          </div>
        )}
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className={cn('w-10 h-10 rounded-full flex items-center justify-center text-white font-medium', roleColors[role])}>
            {role.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-sidebar-foreground">
              {userName || `${role.charAt(0).toUpperCase()}${role.slice(1)} User`}
            </p>
            <p className="text-xs text-sidebar-foreground/50">Active</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="text-sidebar-foreground/50 hover:text-sidebar-foreground"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
