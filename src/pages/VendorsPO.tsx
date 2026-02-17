import { ClipboardList, Loader2, Plus, Truck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePurchaseOrders, useVendors } from '@/hooks/useSupabase';
import { cn, formatCurrency } from '@/lib/utils';

const statusStyles: Record<string, string> = {
  DRAFT: 'bg-warning/10 text-warning border-warning/30',
  SENT: 'bg-info/10 text-info border-info/30',
  RECEIVED: 'bg-success/10 text-success border-success/30',
  CANCELLED: 'bg-destructive/10 text-destructive border-destructive/30',
};

export default function VendorsPO() {
  const { data: vendors, isLoading: vendorsLoading } = useVendors();
  const { data: purchaseOrders, isLoading: poLoading } = usePurchaseOrders();

  if (vendorsLoading || poLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const pendingPOs = purchaseOrders?.filter(po => ['DRAFT', 'SENT'].includes(po.status)) || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Vendors & PO</h1>
          <p className="text-muted-foreground mt-1">Suppliers and purchase order tracking</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Plus className="w-4 h-4 mr-2" />
            Add Vendor
          </Button>
          <Button className="bg-gradient-warm">
            <Plus className="w-4 h-4 mr-2" />
            Create PO
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Truck className="w-6 h-6 text-primary" />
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
                <ClipboardList className="w-6 h-6 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">{purchaseOrders?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Total POs</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
                <ClipboardList className="w-6 h-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{pendingPOs.length}</p>
                <p className="text-sm text-muted-foreground">Pending POs</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Vendors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {vendors?.map(vendor => (
                <div key={vendor.id} className="p-4 bg-secondary/30 rounded-lg">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{vendor.name}</p>
                    <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                      Active
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-2 space-y-1">
                    {vendor.contact && <p>Contact: {vendor.contact}</p>}
                    {vendor.email && <p>Email: {vendor.email}</p>}
                    {vendor.address && <p>Address: {vendor.address}</p>}
                  </div>
                </div>
              ))}
              {!vendors?.length && (
                <div className="text-sm text-muted-foreground">No vendors yet.</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Purchase Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {purchaseOrders?.map(po => (
                <div key={po.id} className="p-4 bg-secondary/30 rounded-lg">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{po.vendors?.name || 'Unknown Vendor'}</p>
                    <Badge variant="outline" className={cn(statusStyles[po.status] || 'bg-muted text-muted-foreground')}>
                      {po.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                    <span>{po.purchase_order_items?.length || 0} items</span>
                    <span>{formatCurrency(Number(po.total_amount || 0))}</span>
                  </div>
                </div>
              ))}
              {!purchaseOrders?.length && (
                <div className="text-sm text-muted-foreground">No purchase orders yet.</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
