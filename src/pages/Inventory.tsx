import { Package, AlertTriangle, TrendingUp, TrendingDown, Plus, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useMenuItems, useVendors, usePurchaseOrders } from '@/hooks/useSupabase';
import { cn, formatCurrency } from '@/lib/utils';

export default function Inventory() {
  const { data: menuItems, isLoading: menuLoading } = useMenuItems();
  const { data: vendors, isLoading: vendorsLoading } = useVendors();
  const { data: purchaseOrders, isLoading: poLoading } = usePurchaseOrders();

  if (menuLoading || vendorsLoading || poLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const availableItems = menuItems?.filter(item => item.available) || [];
  const unavailableItems = menuItems?.filter(item => !item.available) || [];
  const pendingPOs = purchaseOrders?.filter(po => ['DRAFT', 'SENT'].includes(po.status)) || [];

  const categoryCounts = (menuItems || []).reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});
  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Inventory</h1>
          <p className="text-muted-foreground mt-1">Stock overview and management</p>
        </div>
        <Button className="bg-gradient-warm">
          <Plus className="w-4 h-4 mr-2" />
          Add Menu Item
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Package className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{menuItems?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Total Items</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{unavailableItems.length}</p>
                <p className="text-sm text-muted-foreground">Unavailable Items</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{vendors?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Active Vendors</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-info/10 flex items-center justify-center">
                <TrendingDown className="w-6 h-6 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">{pendingPOs.length}</p>
                <p className="text-sm text-muted-foreground">Pending Orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Unavailable Items */}
      {unavailableItems.length > 0 && (
        <Card className="border-warning/50 bg-warning/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-warning">
              <AlertTriangle className="w-5 h-5" />
              Unavailable Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {unavailableItems.map(item => (
                <div key={item.id} className="p-4 bg-card rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{item.name}</span>
                    <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">
                      Unavailable
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.category}</p>
                  <p className="text-sm font-semibold mt-2">{formatCurrency(Number(item.price))}</p>
                  <Button size="sm" variant="outline" className="w-full mt-3">
                    Update Availability
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Menu Items */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Menu Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2 mb-6">
            {topCategories.map(([category, count]) => (
              <Badge key={category} variant="outline" className="px-3 py-1">
                {category}: {count}
              </Badge>
            ))}
          </div>
          <div className="space-y-4">
            {menuItems?.map(item => (
              <div key={item.id} className="flex items-center gap-4 p-4 bg-secondary/30 rounded-lg">
                <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                  <Package className="w-6 h-6 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium">{item.name}</span>
                    <Badge
                      variant="outline"
                      className={cn(
                        item.available && 'bg-success/10 text-success border-success/30',
                        !item.available && 'bg-warning/10 text-warning border-warning/30'
                      )}
                    >
                      {item.available ? 'Available' : 'Unavailable'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.category}</p>
                  {item.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{item.description}</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatCurrency(Number(item.price))}</p>
                  {item.tags?.length > 0 && (
                    <p className="text-xs text-muted-foreground">{item.tags.slice(0, 2).join(', ')}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
