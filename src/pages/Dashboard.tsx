import { 
  TrendingUp, 
  Receipt, 
  Users, 
  DollarSign,
  UtensilsCrossed,
  AlertTriangle,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { WeatherWidget } from '@/components/widgets/WeatherWidget';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useOrders, useInvoices, useStockItems, useTables, useUpdateInvoice, useDiscounts, useFeedbackSummary } from '@/hooks/useSupabase';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/restaurant';
import { formatCurrency } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

interface DashboardProps {
  role: UserRole;
}

export default function Dashboard({ role }: DashboardProps) {
  const { profile } = useAuth();
  const { data: orders, isLoading: ordersLoading, refetch: refetchOrders } = useOrders();
  const { data: invoices, isLoading: invoicesLoading, refetch: refetchInvoices } = useInvoices();
  const { data: discounts } = useDiscounts();
  const { data: stockItems, isLoading: stockLoading } = useStockItems();
  const { data: tables, isLoading: tablesLoading, refetch: refetchTables } = useTables();
  const updateInvoice = useUpdateInvoice();
  const { data: feedbackSummary } = useFeedbackSummary();

  const isLoading = ordersLoading || invoicesLoading || stockLoading || tablesLoading;

  const now = new Date();
  const hour = now.getHours();
  const greeting =
    hour < 12 ? 'Good morning' :
    hour < 18 ? 'Good afternoon' :
    'Good evening';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayOrders = (orders || []).filter(o => {
    const created = new Date(o.created_at);
    return created >= today && created < tomorrow;
  });

  const todayInvoices = (invoices || []).filter(i => {
    const created = new Date(i.created_at);
    return created >= today && created < tomorrow;
  });

  const todaySalesFromInvoices = todayInvoices
    .filter(i => ['PAID', 'FINAL', 'UNPAID'].includes(i.status))
    .reduce((sum, i) => sum + Number(i.total || 0), 0);

  const todaySalesFromOrders = todayOrders.reduce((sum, order) => {
    const orderTotal = (order.order_items || []).reduce((acc, item) => {
      const price = Number(item.menu_items?.price || 0);
      return acc + price * Number(item.quantity || 0);
    }, 0);
    return sum + orderTotal;
  }, 0);

  const todaysSales = todaySalesFromInvoices > 0 ? todaySalesFromInvoices : todaySalesFromOrders;

  const activeOrders = (orders || [])
    .filter(o => ['pending', 'sent', 'cooking'].includes(o.status))
    .filter(o => (o.order_items?.length || 0) > 0);
  const pendingOrders = (orders || [])
    .filter(o => o.status === 'pending')
    .filter(o => (o.order_items?.length || 0) > 0);

  const latestInvoiceByOrder = new Map<string, (typeof invoices)[number]>();
  (invoices || []).forEach((inv) => {
    if (!inv.order_id) return;
    const existing = latestInvoiceByOrder.get(inv.order_id);
    if (!existing || new Date(inv.created_at).getTime() > new Date(existing.created_at).getTime()) {
      latestInvoiceByOrder.set(inv.order_id, inv);
    }
  });

  const unpaidInvoices = Array.from(latestInvoiceByOrder.values())
    .filter(inv => {
      const created = new Date(inv.created_at);
      return created >= today && created < tomorrow;
    })
    .filter(inv => inv.status === 'UNPAID');

  const unpaidTotal = unpaidInvoices.reduce((sum, i) => sum + Number(i.total || 0), 0);

  const occupiedTables = (tables || []).filter(t => t.status === 'occupied');
  const tableCount = (tables || []).length || 0;
  const occupiedPercent = tableCount > 0 ? Math.round((occupiedTables.length / tableCount) * 100) : 0;

  const hourlySales = Array.from({ length: 12 }, (_, idx) => {
    const hour = 9 + idx;
    const label = `${hour > 12 ? hour - 12 : hour}${hour >= 12 ? 'PM' : 'AM'}`;
    return { hour: label, sales: 0 };
  });

  todayOrders.forEach(order => {
    const created = new Date(order.created_at);
    const hour = created.getHours();
    const bucketIndex = hour - 9;
    if (bucketIndex >= 0 && bucketIndex < hourlySales.length) {
      const orderTotal = (order.order_items || []).reduce((acc, item) => {
        const price = Number(item.menu_items?.price || 0);
        return acc + price * Number(item.quantity || 0);
      }, 0);
      hourlySales[bucketIndex].sales += orderTotal;
    }
  });

  const itemSales: Record<string, { quantity: number; revenue: number }> = {};
  todayOrders.forEach(order => {
    (order.order_items || []).forEach(item => {
      const name = item.menu_items?.name || 'Unknown';
      const price = Number(item.menu_items?.price || 0);
      if (!itemSales[name]) itemSales[name] = { quantity: 0, revenue: 0 };
      itemSales[name].quantity += Number(item.quantity || 0);
      itemSales[name].revenue += price * Number(item.quantity || 0);
    });
  });

  const topSellingItems = Object.entries(itemSales)
    .map(([name, data]) => ({ name, quantity: data.quantity, revenue: data.revenue }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const stats = [
    { 
      label: "Today's Sales", 
      value: formatCurrency(todaysSales), 
      change: `${todayOrders.length} orders`, 
      up: true,
      icon: DollarSign,
      color: 'bg-success/10 text-success'
    },
    { 
      label: 'Active Orders', 
      value: String(activeOrders.length), 
      change: `${pendingOrders.length} pending`,
      up: true,
      icon: UtensilsCrossed,
      color: 'bg-primary/10 text-primary'
    },
    { 
      label: 'Unpaid Bills', 
      value: String(unpaidInvoices.length), 
      change: formatCurrency(unpaidTotal),
      up: false,
      icon: Receipt,
      color: 'bg-warning/10 text-warning'
    },
    { 
      label: 'Tables Occupied', 
      value: `${occupiedTables.length}/${tableCount}`, 
      change: `${occupiedPercent}%`,
      up: true,
      icon: Users,
      color: 'bg-info/10 text-info'
    },
  ];

  const lowStockItems = stockItems?.filter(item => Number(item.current_stock) < Number(item.min_stock)) || [];

  const cashierTableOrders = todayOrders
    .filter(o => ['pending', 'sent', 'cooking', 'ready', 'served'].includes(o.status))
    .filter(o => (o.order_items?.length || 0) > 0)
    .map(order => {
      const orderTotal = (order.order_items || []).reduce((acc, item) => {
        const price = Number(item.menu_items?.price || 0);
        return acc + price * Number(item.quantity || 0);
      }, 0);

      const tableNumber = order.tables?.number;
      const latestInvoice = (invoices || [])
        .filter(inv => inv.order_id === order.id)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];

      const paymentStatus = latestInvoice?.status || 'NO_INVOICE';

      return {
        id: order.id,
        tableNumber,
        orderStatus: order.status,
        orderTotal,
        invoiceId: latestInvoice?.id,
        paymentStatus,
      };
    })
    .filter(order => order.paymentStatus !== 'PAID');

  const handleMarkPaid = async (_orderId: string, invoiceId?: string | null) => {
    if (!invoiceId) {
      toast.error('No invoice found for this table');
      return;
    }
    try {
      await updateInvoice.mutateAsync({
        id: invoiceId,
        updates: { status: 'PAID', paid_at: new Date().toISOString() }
      });
      toast.success('Payment marked as paid');
      await refetchInvoices();
      await refetchTables();
      await refetchOrders();
    } catch (error) {
      console.error('Failed to mark paid', error);
      const message = error instanceof Error ? error.message : 'Failed to mark paid';
      toast.error(message);
    }
  };

  const handleCreateInvoice = async (orderId: string, tableNumber?: number) => {
    const order = todayOrders.find(o => o.id === orderId);
    if (!order || !tableNumber) return;
    const items = order.order_items || [];
    if (items.length === 0) return;

    const subtotal = items.reduce((sum, item) => {
      const price = Number(item.menu_items?.price || 0);
      return sum + price * Number(item.quantity || 0);
    }, 0);

    const calculateDiscount = (discount: any) => {
      if (!discount) return 0;
      let discountValue = 0;

      if (discount.type === 'percentage') {
        discountValue = subtotal * (Number(discount.value) / 100);
      } else if (discount.type === 'fixed') {
        discountValue = Number(discount.value);
      } else if (discount.type === 'category') {
        const categorySubtotal = items.reduce((sum, item) => {
          if ((item.menu_items?.category || '') === discount.category) {
            return sum + Number(item.menu_items?.price || 0) * Number(item.quantity || 0);
          }
          return sum;
        }, 0);
        discountValue = categorySubtotal * (Number(discount.value) / 100);
      } else if (discount.type === 'happy_hour') {
        discountValue = subtotal * (Number(discount.value) / 100);
      } else if (discount.type === 'bogo') {
        const buyQty = Number(discount.buy_qty || 0);
        const getQty = Number(discount.get_qty || 0);
        const unitPrices: number[] = [];
        items.forEach((item) => {
          const qty = Number(item.quantity || 0);
          const price = Number(item.menu_items?.price || 0);
          for (let i = 0; i < qty; i += 1) unitPrices.push(price);
        });
        unitPrices.sort((a, b) => a - b);
        const groupSize = buyQty + getQty;
        const totalQty = unitPrices.length;
        const freeUnits = groupSize > 0 ? Math.floor(totalQty / groupSize) * getQty : 0;
        discountValue = unitPrices.slice(0, freeUnits).reduce((sum, price) => sum + price, 0);
      }

      if (discount.min_bill && subtotal < Number(discount.min_bill)) {
        return 0;
      }
      if (discount.max_discount) {
        discountValue = Math.min(discountValue, Number(discount.max_discount));
      }
      return Math.max(0, discountValue);
    };

    const discountRecord = order.discount_id
      ? (discounts || []).find((d: any) => d.id === order.discount_id)
      : null;
    const now = new Date();
    const discountValid = discountRecord
      ? !!discountRecord.active &&
        (!discountRecord.valid_from || now >= new Date(discountRecord.valid_from)) &&
        (!discountRecord.valid_until || now <= new Date(discountRecord.valid_until)) &&
        (!discountRecord.usage_limit || Number(discountRecord.usage_count || 0) < Number(discountRecord.usage_limit))
      : false;
    const appliedDiscount = discountValid ? discountRecord : null;
    const discountAmount = appliedDiscount ? calculateDiscount(appliedDiscount) : 0;
    const discountType = appliedDiscount?.type === 'percentage' || appliedDiscount?.type === 'category' || appliedDiscount?.type === 'happy_hour'
      ? 'percentage'
      : appliedDiscount
      ? 'fixed'
      : null;
    const couponCode = appliedDiscount?.code || null;
    const total = Math.max(0, subtotal - discountAmount);

    try {
      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert({
          order_id: order.id,
          table_number: tableNumber,
          subtotal,
          discount: discountAmount,
          discount_type: discountType,
          coupon_code: couponCode,
          tip: 0,
          total,
          status: 'UNPAID',
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      const invoiceItems = items.map((item) => ({
        invoice_id: invoice.id,
        menu_item_id: item.menu_item_id,
        quantity: item.quantity,
        price: Number(item.menu_items?.price || 0),
        notes: item.notes || null,
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(invoiceItems);
      if (itemsError) throw itemsError;

      if (appliedDiscount) {
        await supabase
          .from('discounts')
          .update({ usage_count: Number(appliedDiscount.usage_count || 0) + 1 })
          .eq('id', appliedDiscount.id);
      }

      await refetchInvoices();
      await refetchOrders();
    } catch (error) {
      console.error('Failed to create invoice', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 lux-surface">
      {/* Header */}
      <div className="lux-card p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-2">
          <div className="lux-chip">
            <span className="text-primary">Savory POS</span>
            <span className="text-muted-foreground">Daily Brief</span>
          </div>
          <h1 className="lux-title">{greeting}! ??</h1>
          <p className="lux-subtitle">
            Here's a refined snapshot of Today's restaurant performance.
          </p>
        </div>
        <WeatherWidget compact />
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, idx) => (
          <div key={idx} className="lux-kpi hover:shadow-lg transition-all">
            <div className="flex items-center justify-between">
              <div className={`lux-kpi-icon ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div className={`flex items-center gap-1 text-xs ${stat.up ? 'text-success' : 'text-warning'}`}>
                {stat.change}
                {stat.up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
              </div>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart (hide for waiter and cashier) */}
        {role !== 'waiter' && role !== 'cashier' && (
          <Card className="lg:col-span-2 lux-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TrendingUp className="w-5 h-5 text-primary" />
                Today's Revenue Curve
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlySales}>
                    <defs>
                      <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(14, 62%, 55%)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(14, 62%, 55%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="hour" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      stroke="hsl(14, 62%, 55%)"
                      strokeWidth={2}
                      fill="url(#salesGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Cashier Table Payments (placed above recommendations) */}
        {role === 'cashier' && (
          <Card className="lg:col-span-2 lux-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary" />
                Table Payments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {cashierTableOrders.length > 0 ? cashierTableOrders.map((order) => {
                  const canCreateInvoice = order.paymentStatus === 'NO_INVOICE' && order.orderStatus === 'served';
                  const canMarkPaid = order.paymentStatus !== 'PAID' && order.paymentStatus !== 'NO_INVOICE' && order.orderStatus === 'served';
                  const paymentLabel = order.paymentStatus === 'NO_INVOICE' ? 'No Invoice' : order.paymentStatus;
                  return (
                    <div key={order.id} className="p-3 bg-secondary/50 rounded-lg flex items-center justify-between">
                      <div>
                        <p className="font-medium">Table {order.tableNumber ?? 'N/A'}</p>
                        <p className="text-xs text-muted-foreground">Order: {order.orderStatus}</p>
                        <p className="text-xs text-muted-foreground">Total: {formatCurrency(order.orderTotal)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <Badge
                          variant="outline"
                          className={
                            paymentLabel === 'PAID'
                              ? 'bg-success/10 text-success border-success/30'
                              : paymentLabel === 'No Invoice'
                                ? 'bg-muted text-muted-foreground border-muted'
                                : 'bg-warning/10 text-warning border-warning/30'
                          }
                        >
                          {paymentLabel}
                        </Badge>
                        {order.paymentStatus === 'NO_INVOICE' ? (
                          <Button
                            size="sm"
                            onClick={() => handleCreateInvoice(order.id, order.tableNumber)}
                            disabled={!canCreateInvoice}
                            className="bg-gradient-warm hover:opacity-90"
                            title={canCreateInvoice ? '' : 'Order must be served to create invoice'}
                          >
                            Create Invoice
                          </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleMarkPaid(order.id, order.invoiceId)}
                              disabled={!canMarkPaid}
                              className="bg-gradient-warm hover:opacity-90"
                              title={order.paymentStatus === 'PAID' ? 'Already paid' : (canMarkPaid ? '' : 'Order must be served to mark paid')}
                            >
                              Mark Paid
                            </Button>
                          )}
                      </div>
                    </div>
                  );
                }) : (
                  <p className="text-muted-foreground text-center py-4">No active table orders.</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Weather Widget Full */}
        <WeatherWidget />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Selling Items */}
        {role !== 'waiter' && (
          <Card className="lux-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UtensilsCrossed className="w-5 h-5 text-primary" />
                Top Selling Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topSellingItems.length > 0 ? topSellingItems.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-full bg-gradient-warm text-white flex items-center justify-center text-sm font-bold">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.quantity} sold</p>
                      </div>
                    </div>
                    <span className="font-bold text-success">{formatCurrency(item.revenue)}</span>
                  </div>
                )) : (
                  <p className="text-muted-foreground text-center py-4">No sales yet today.</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}


        {/* Low Stock Alerts */}
        {['manager', 'admin'].includes(role) && (
          <Card className="lux-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-warning" />
                Low Stock Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {lowStockItems.length > 0 ? (
                  lowStockItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 bg-warning/5 rounded-lg border border-warning/20">
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">Min: {item.min_stock} {item.unit}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20">
                          {item.current_stock} {item.unit}
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground text-center py-4">All stock levels are healthy!</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Daily Feedback Summary */}
        {['manager', 'admin'].includes(role) && (
          <Card className="lux-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Daily Feedback Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              {feedbackSummary ? (
                <div className="space-y-3">
                  <div className="text-xs text-muted-foreground">
                    Date: {feedbackSummary.summary_date} • Total: {feedbackSummary.total_feedback}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>Food: {feedbackSummary.avg_food_quality ?? 'N/A'}</div>
                    <div>Service: {feedbackSummary.avg_service ?? 'N/A'}</div>
                    <div>Delivery: {feedbackSummary.avg_delivery ?? 'N/A'}</div>
                    <div>Ambience: {feedbackSummary.avg_ambience ?? 'N/A'}</div>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{feedbackSummary.summary_text}</p>
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">No feedback summary yet.</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Recent Orders for Waiters */}
        {role === 'waiter' && orders && (
          <Card className="lux-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary" />
                Your Active Orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {orders
                  .filter(o => ['pending', 'sent', 'cooking'].includes(o.status))
                  .filter(o => (o.order_items?.length || 0) > 0)
                  .slice(0, 5)
                  .map(order => (
                  <div key={order.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
                    <div>
                      <p className="font-medium">Table {order.tables?.number || 'N/A'}</p>
                      <p className="text-xs text-muted-foreground">{order.order_items?.length || 0} items</p>
                    </div>
                    <Badge className={order.status === 'cooking' ? 'bg-warning text-warning-foreground' : 'bg-primary text-primary-foreground'}>
                      {order.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
