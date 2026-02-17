import { Minus, Plus, Trash2, Send, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { OrderItem } from '@/types/restaurant';
import { formatCurrency } from '@/lib/utils';

interface OrderCartProps {
  tableNumber: number;
  items: OrderItem[];
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onSendToKitchen: () => void;
  onCreateInvoice: () => void;
  onCancelOrder: () => void;
  canCancel: boolean;
  showDiscount?: boolean;
  discountOptions?: { id: string; label: string }[];
  selectedDiscountId?: string;
  onSelectDiscount?: (discountId: string) => void;
  discountAmount?: number;
}

export function OrderCart({
  tableNumber,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onSendToKitchen,
  onCreateInvoice,
  onCancelOrder,
  canCancel,
  showDiscount = false,
  discountOptions = [],
  selectedDiscountId,
  onSelectDiscount,
  discountAmount = 0,
}: OrderCartProps) {
  const subtotal = items.reduce((sum, item) => {
    const price = item.menu_items?.price || 0;
    return sum + price * item.quantity;
  }, 0);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const tax = discountedSubtotal * 0.08;
  const total = discountedSubtotal + tax;

  const pendingItems = items.filter(item => item.status === 'pending');
  const sentItems = items.filter(item => item.status !== 'pending');

  return (
    <Card className="h-full flex flex-col glass-card">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <span>Table {tableNumber}</span>
          <span className="text-sm font-normal text-muted-foreground">
            {items.length} item{items.length !== 1 ? 's' : ''}
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 p-0">
        <ScrollArea className="h-[400px] px-6">
          {sentItems.length > 0 && (
            <>
              <div className="py-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  Sent to Kitchen
                </span>
              </div>
              {sentItems.map(item => (
                <div key={item.id} className="order-item opacity-60">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.menu_items?.name || 'Unknown Item'}</p>
                    <p className="text-xs text-muted-foreground capitalize">{item.status}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">Ã{item.quantity}</span>
                    <span className="font-medium">{formatCurrency((item.menu_items?.price || 0) * item.quantity)}</span>
                  </div>
                </div>
              ))}
              <Separator className="my-3" />
            </>
          )}

          {pendingItems.length > 0 && (
            <>
              <div className="py-2">
                <span className="text-xs font-medium text-primary uppercase tracking-wide">
                  New Items
                </span>
              </div>
              {pendingItems.map(item => (
                <div key={item.id} className="order-item">
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.menu_items?.name || 'Unknown Item'}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(item.menu_items?.price || 0)} each</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onUpdateQuantity(item.id, -1)}
                      className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-medium">{item.quantity}</span>
                    <button
                      onClick={() => onUpdateQuantity(item.id, 1)}
                      className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-primary/10 hover:text-primary transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors ml-2"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}

          {items.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              <p>No items in order</p>
              <p className="text-sm">Select menu items to add</p>
            </div>
          )}
        </ScrollArea>
      </CardContent>

      <CardFooter className="flex-col gap-4 pt-4 border-t">
        <div className="w-full space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          {showDiscount && discountAmount > 0 && (
            <div className="flex justify-between text-success">
              <span className="text-muted-foreground">Discount</span>
              <span>-{formatCurrency(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground">Tax (8%)</span>
            <span>{formatCurrency(tax)}</span>
          </div>
          <Separator />
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span className="text-primary">{formatCurrency(total)}</span>
          </div>
        </div>

        {showDiscount && (
          <div className="w-full">
            <label className="text-xs text-muted-foreground">Apply Discount</label>
            <select
              className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              value={selectedDiscountId || ''}
              onChange={(e) => onSelectDiscount?.(e.target.value)}
            >
              <option value="">No discount</option>
              {discountOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>{opt.label}</option>
              ))}
            </select>
          </div>
        )}

        <div className="w-full grid grid-cols-2 gap-2">
          <Button
            onClick={onSendToKitchen}
            disabled={pendingItems.length === 0}
            className="bg-gradient-forest hover:opacity-90"
          >
            <Send className="w-4 h-4 mr-2" />
            Send Kitchen
          </Button>
          <Button
            onClick={onCreateInvoice}
            disabled={items.length === 0}
            variant="default"
            className="bg-gradient-warm hover:opacity-90"
          >
            <Receipt className="w-4 h-4 mr-2" />
            Invoice
          </Button>
        </div>
        <Button
          onClick={onCancelOrder}
          disabled={!canCancel}
          variant="outline"
          className="w-full"
          title={canCancel ? '' : 'Cannot cancel after sending to kitchen'}
        >
          Cancel Order
        </Button>
      </CardFooter>
    </Card>
  );
}
