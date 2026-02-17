import { useMemo, useState } from 'react';
import { TrendingUp, DollarSign, Receipt, Users, Calendar, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useOrders, useInvoices, useMenuItems } from '@/hooks/useSupabase';
import { formatCurrency } from '@/lib/utils';

export default function Reports() {
  const { data: orders, isLoading: ordersLoading } = useOrders();
  const { data: invoices, isLoading: invoicesLoading } = useInvoices();
  const { data: menuItems, isLoading: menuLoading } = useMenuItems();

  const isLoading = ordersLoading || invoicesLoading || menuLoading;

  const today = new Date();
  const recentDays = useMemo(() => {
    const start = new Date(today);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - 6);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [today]);
  const [selectedDayIndex, setSelectedDayIndex] = useState(String(recentDays.length - 1));

  const selectedDate = recentDays[Number(selectedDayIndex)];
  const dayStart = new Date(selectedDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayStart.getDate() + 1);

  const hours = Array.from({ length: 12 }, (_, i) => i + 9); // 9 AM - 8 PM

  const paidInvoices = (invoices || []).filter(i => ['PAID', 'FINAL', 'UNPAID'].includes(i.status));

  const todayInvoices = paidInvoices.filter(i => {
    const created = new Date(i.created_at);
    return created >= dayStart && created < dayEnd;
  });
  const todayOrders = (orders || []).filter(o => {
    const created = new Date(o.created_at);
    return created >= dayStart && created < dayEnd;
  });

  const totalRevenue = todayInvoices.reduce((sum, i) => sum + Number(i.total || 0), 0) ||
    todayOrders.reduce((sum, o) => {
      return sum + (o.order_items || []).reduce((acc, item) => {
        const price = Number(item.menu_items?.price || 0);
        return acc + price * Number(item.quantity || 0);
      }, 0);
    }, 0);

  const totalOrders = todayOrders.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const categoryMap: Record<string, number> = {};
  todayOrders.forEach(order => {
    (order.order_items || []).forEach(item => {
      const category = item.menu_items?.category || 'Other';
      const price = Number(item.menu_items?.price || 0);
      categoryMap[category] = (categoryMap[category] || 0) + price * Number(item.quantity || 0);
    });
  });

  const categoryData = Object.entries(categoryMap).map(([name, value], idx) => ({
    name,
    value,
    color: ['hsl(42, 95%, 48%)', 'hsl(210, 60%, 40%)', 'hsl(150, 40%, 35%)', 'hsl(280, 60%, 50%)', 'hsl(20, 70%, 50%)'][idx % 5]
  }));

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

  const hourlyData = hours.map(hour => {
    const startHour = new Date(dayStart);
    startHour.setHours(hour, 0, 0, 0);
    const endHour = new Date(startHour);
    endHour.setHours(hour + 1, 0, 0, 0);

    const hourInvoices = todayInvoices.filter(i => {
      const created = new Date(i.created_at);
      return created >= startHour && created < endHour;
    });
    const hourOrders = todayOrders.filter(o => {
      const created = new Date(o.created_at);
      return created >= startHour && created < endHour;
    });
    const sales = hourInvoices.reduce((sum, i) => sum + Number(i.total || 0), 0) ||
      hourOrders.reduce((sum, o) => {
        return sum + (o.order_items || []).reduce((acc, item) => {
          const price = Number(item.menu_items?.price || 0);
          return acc + price * Number(item.quantity || 0);
        }, 0);
      }, 0);
    const label = new Date(startHour).toLocaleTimeString('en-US', { hour: 'numeric' });
    return { hour: label, sales };
  });

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Sales Reports</h1>
          <p className="text-muted-foreground mt-1">Analytics and insights</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedDayIndex} onValueChange={setSelectedDayIndex}>
            <SelectTrigger className="w-[170px]">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Select day" />
            </SelectTrigger>
            <SelectContent>
              {recentDays.map((day, idx) => (
                <SelectItem key={day.toISOString()} value={String(idx)}>
                  {day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', value: formatCurrency(totalRevenue), change: 'Selected day', icon: DollarSign, color: 'bg-success/10 text-success' },
          { label: 'Total Orders', value: String(totalOrders), change: 'Selected day', icon: Receipt, color: 'bg-primary/10 text-primary' },
          { label: 'Avg. Order Value', value: formatCurrency(avgOrderValue), change: 'Selected day', icon: TrendingUp, color: 'bg-info/10 text-info' },
          { label: 'Customers Served', value: String(totalOrders), change: 'Approx', icon: Users, color: 'bg-warning/10 text-warning' },
        ].map((stat, idx) => (
          <Card key={idx} className="glass-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                  {stat.change}
                </Badge>
              </div>
              <div className="mt-4">
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today Sales Chart */}
        <Card className="lg:col-span-2 glass-card">
          <CardHeader>
            <CardTitle>Today Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyData}>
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
                  <Bar dataKey="sales" fill="hsl(14, 62%, 55%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Sales by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-4">
              {categoryData.map((cat, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-sm">{cat.name}</span>
                  </div>
                  <span className="text-sm font-medium">{formatCurrency(cat.value)}</span>
                </div>
              ))}
              {categoryData.length === 0 && (
                <p className="text-muted-foreground text-sm">No category data yet.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Items */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Top Selling Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topSellingItems.length > 0 ? topSellingItems.map((item, idx) => (
              <div key={idx} className="flex items-center gap-4">
                <span className="w-8 h-8 rounded-full bg-gradient-warm text-white flex items-center justify-center text-sm font-bold">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium">{item.name}</span>
                    <span className="font-bold text-success">{formatCurrency(item.revenue)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-warm rounded-full"
                        style={{ width: `${(item.revenue / topSellingItems[0].revenue) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground">{item.quantity} sold</span>
                  </div>
                </div>
              </div>
            )) : (
              <p className="text-muted-foreground text-center py-4">No sales yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
