import { useMemo, useState } from 'react';
import { Loader2, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useOrders } from '@/hooks/useSupabase';
import { formatCurrency } from '@/lib/utils';

export default function ItemSales() {
  const { data: orders, isLoading } = useOrders();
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

  const salesData = useMemo(() => {
    const itemSales: Record<string, { quantity: number; revenue: number; category: string }> = {};
    (orders || []).forEach(order => {
      const created = new Date(order.created_at);
      if (created < dayStart || created >= dayEnd) return;
      (order.order_items || []).forEach(item => {
        const name = item.menu_items?.name || 'Unknown';
        const category = item.menu_items?.category || 'Other';
        const price = Number(item.menu_items?.price || 0);
        if (!itemSales[name]) itemSales[name] = { quantity: 0, revenue: 0, category };
        itemSales[name].quantity += Number(item.quantity || 0);
        itemSales[name].revenue += price * Number(item.quantity || 0);
      });
    });
    return Object.entries(itemSales)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [orders, dayStart, dayEnd]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Item Sales</h1>
          <p className="text-muted-foreground mt-1">Per-item performance summary</p>
        </div>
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
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {salesData.map(item => (
              <div key={item.name} className="p-4 bg-secondary/30 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.category}</p>
                  </div>
                  <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                    {item.quantity} sold
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-sm mt-3">
                  <span className="text-muted-foreground">Revenue</span>
                  <span className="font-semibold">{formatCurrency(item.revenue)}</span>
                </div>
              </div>
            ))}
            {!salesData.length && (
              <div className="text-sm text-muted-foreground">No sales for this day.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
