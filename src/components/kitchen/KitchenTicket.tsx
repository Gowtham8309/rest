import { Clock, CheckCircle, ChefHat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Order, OrderStatus } from '@/types/restaurant';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';

interface KitchenTicketProps {
  order: Order;
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
}

export function KitchenTicket({ order, onUpdateStatus }: KitchenTicketProps) {
  const tableNumber = order.tables?.number || parseInt(order.table_id.replace(/\D/g, ''));
  const latestItemTime = order.order_items?.reduce((latest, item) => {
    const t = new Date(item.created_at).getTime();
    return t > latest ? t : latest;
  }, 0) || 0;
  const baseTime = Math.max(new Date(order.created_at).getTime(), latestItemTime, new Date(order.updated_at).getTime());
  const timeAgo = Math.max(0, Math.floor((Date.now() - baseTime) / 60000));

  const ticketClass = {
    pending: 'kitchen-ticket-new',
    sent: 'kitchen-ticket-new',
    cooking: 'kitchen-ticket-cooking',
    ready: 'kitchen-ticket-ready',
    served: '',
  };

  const statusColors = {
    pending: 'bg-primary text-primary-foreground',
    sent: 'bg-info text-info-foreground',
    cooking: 'bg-warning text-warning-foreground',
    ready: 'bg-success text-success-foreground',
    served: 'bg-muted text-muted-foreground',
  };

  const orderTotal = order.order_items?.reduce((sum, item) => {
    const price = Number(item.menu_items?.price || 0);
    return sum + price * Number(item.quantity || 0);
  }, 0) || 0;

  return (
    <div className={cn('kitchen-ticket animate-slide-up', ticketClass[order.status])}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold">#{tableNumber}</span>
          <Badge className={statusColors[order.status]}>
            {order.status.toUpperCase()}
          </Badge>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span className="text-sm">{timeAgo}m ago</span>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        {order.order_items?.map(item => (
          <div key={item.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
                {item.quantity}
              </span>
              <span className="font-medium">{item.menu_items?.name || 'Unknown Item'}</span>
            </div>
            <Badge variant="outline" className="text-xs capitalize">
              {item.status}
            </Badge>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">
            Waiter: {order.profiles?.full_name || order.profiles?.email || 'Unknown'}
          </span>
          <span className="text-xs text-muted-foreground">
            Total: {formatCurrency(orderTotal)}
          </span>
        </div>
        <div className="flex gap-2">
          {order.status === 'pending' || order.status === 'sent' ? (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'cooking')}
              className="bg-warning text-warning-foreground hover:bg-warning/90"
            >
              <ChefHat className="w-4 h-4 mr-1" />
              Start
            </Button>
          ) : order.status === 'cooking' ? (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'ready')}
              className="bg-success text-success-foreground hover:bg-success/90"
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Ready
            </Button>
          ) : order.status === 'ready' ? (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'served')}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Served
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
