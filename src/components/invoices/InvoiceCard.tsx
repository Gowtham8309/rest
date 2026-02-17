import { Receipt, Clock, User, Printer, MoreVertical } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Invoice, InvoiceStatus } from '@/types/restaurant';
import { cn, formatCurrency } from '@/lib/utils';

interface InvoiceCardProps {
  invoice: Invoice;
  onView: () => void;
  onPrint: () => void;
  onVoid?: () => void;
  onRefund?: () => void;
  onApplyDiscount?: () => void;
}

const statusConfig: Record<InvoiceStatus, { class: string; label: string }> = {
  DRAFT: { class: 'status-draft', label: 'Draft' },
  FINAL: { class: 'status-final', label: 'Final' },
  PAID: { class: 'status-paid', label: 'Paid' },
  UNPAID: { class: 'status-unpaid', label: 'Unpaid' },
  VOID: { class: 'status-void', label: 'Void' },
  REFUNDED: { class: 'status-refunded', label: 'Refunded' },
};

export function InvoiceCard({ invoice, onView, onPrint, onVoid, onRefund, onApplyDiscount }: InvoiceCardProps) {
  const config = statusConfig[invoice.status];
  const itemCount = invoice.invoice_items?.length || 0;

  return (
    <Card 
      className="glass-card hover:shadow-lg transition-all cursor-pointer group"
      onClick={onView}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold">#{invoice.id.slice(0, 8)}</p>
              <p className="text-xs text-muted-foreground">Table {invoice.table_number}</p>
            </div>
          </div>
          <Badge className={cn('status-badge', config.class)}>
            {config.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{itemCount} items</span>
            <span className="font-bold text-lg text-primary">{formatCurrency(invoice.total)}</span>
          </div>

          {invoice.discount > 0 && (
            <div className="flex items-center gap-2 text-xs text-success">
              <span>Discount: -{formatCurrency(invoice.discount)}</span>
              {invoice.coupon_code && <Badge variant="outline" className="text-xs">{invoice.coupon_code}</Badge>}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {new Date(invoice.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            {invoice.cashier_id && (
              <div className="flex items-center gap-1">
                <User className="w-3 h-3" />
                Cashier
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button 
              size="sm" 
              variant="outline" 
              className="flex-1"
              onClick={(e) => {
                e.stopPropagation();
                onPrint();
              }}
            >
              <Printer className="w-4 h-4 mr-1" />
              Print
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  size="sm" 
                  variant="ghost"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onApplyDiscount && invoice.status !== 'PAID' && invoice.status !== 'VOID' && (
                  <DropdownMenuItem onClick={onApplyDiscount}>
                    Apply Discount
                  </DropdownMenuItem>
                )}
                {onVoid && invoice.status !== 'VOID' && invoice.status !== 'REFUNDED' && (
                  <DropdownMenuItem onClick={onVoid} className="text-destructive">
                    Void Invoice
                  </DropdownMenuItem>
                )}
                {onRefund && invoice.status === 'PAID' && (
                  <DropdownMenuItem onClick={onRefund} className="text-warning">
                    Request Refund
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
