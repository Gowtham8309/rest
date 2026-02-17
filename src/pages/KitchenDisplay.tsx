import { useState, useEffect } from 'react';
import { KitchenTicket } from '@/components/kitchen/KitchenTicket';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useOrders, useUpdateOrder, useUpdateOrderItem } from '@/hooks/useSupabase';
import { OrderStatus } from '@/types/restaurant';
import { cn } from '@/lib/utils';
import { RefreshCw, Bell, Volume2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export default function KitchenDisplay() {
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const { data: orders, isLoading, refetch } = useOrders();
  const updateOrder = useUpdateOrder();
  const updateOrderItem = useUpdateOrderItem();

  // Set up realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('orders_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders'
        },
        (payload) => {
          console.log('Order change:', payload);
          refetch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'order_items'
        },
        (payload) => {
          console.log('Order item change:', payload);
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetch]);

  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await updateOrder.mutateAsync({
        id: orderId,
        updates: { status }
      });

      // Also update all order items to the same status
      const order = orders?.find(o => o.id === orderId);
      if (order?.order_items) {
        await Promise.all(
          order.order_items.map(item =>
            updateOrderItem.mutateAsync({
              id: item.id,
              updates: { status }
            })
          )
        );
      }

      toast.success(`Order status updated to ${status}`);
    } catch (error) {
      toast.error('Failed to update order status');
      console.error(error);
    }
  };

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const filteredOrders = orders?.filter(order => {
    const createdAt = new Date(order.created_at);
    const isToday = createdAt >= startOfToday;
    const hasItems = (order.order_items?.length || 0) > 0;
    const statusMatch = filter === 'all' ? order.status !== 'served' : order.status === filter;
    return isToday && statusMatch && hasItems;
  }) || [];

  const stats = {
    pending: orders?.filter(o => {
      const createdAt = new Date(o.created_at);
      return createdAt >= startOfToday && (o.status === 'pending' || o.status === 'sent') && (o.order_items?.length || 0) > 0;
    }).length || 0,
    cooking: orders?.filter(o => {
      const createdAt = new Date(o.created_at);
      return createdAt >= startOfToday && o.status === 'cooking' && (o.order_items?.length || 0) > 0;
    }).length || 0,
    ready: orders?.filter(o => {
      const createdAt = new Date(o.created_at);
      return createdAt >= startOfToday && o.status === 'ready' && (o.order_items?.length || 0) > 0;
    }).length || 0,
  };

  if (isLoading) {
    return (
      <div className="h-screen bg-sidebar flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-sidebar-foreground/60" />
          <p className="text-sidebar-foreground/60">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-sidebar flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border bg-sidebar-accent">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-sidebar-foreground">Kitchen Display</h1>
            <p className="text-sidebar-foreground/60 text-sm">Real-time order management</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Badge className="bg-primary text-primary-foreground animate-pulse-soft">
                {stats.pending} New
              </Badge>
              <Badge className="bg-warning text-warning-foreground">
                {stats.cooking} Cooking
              </Badge>
              <Badge className="bg-success text-success-foreground">
                {stats.ready} Ready
              </Badge>
            </div>
            <Button variant="ghost" size="icon" className="text-sidebar-foreground">
              <Volume2 className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-sidebar-foreground"
              onClick={() => refetch()}
            >
              <RefreshCw className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mt-4">
          {(['all', 'pending', 'sent', 'cooking', 'ready'] as const).map(status => (
            <Button
              key={status}
              variant={filter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(status)}
              className={cn(
                filter === status ? 'bg-primary' : 'bg-sidebar-accent border-sidebar-border text-sidebar-foreground'
              )}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {/* Orders Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredOrders.map(order => (
            <KitchenTicket
              key={order.id}
              order={order as any}
              onUpdateStatus={handleUpdateStatus}
            />
          ))}
        </div>
        {filteredOrders.length === 0 && (
          <div className="text-center py-12 text-sidebar-foreground/60">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No orders to display</p>
            <p className="text-sm">New orders will appear here automatically</p>
          </div>
        )}
      </div>
    </div>
  );
}
