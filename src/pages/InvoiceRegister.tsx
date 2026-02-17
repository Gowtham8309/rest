import { Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useInvoices } from '@/hooks/useSupabase';
import { cn, formatCurrency } from '@/lib/utils';

const statusStyles: Record<string, string> = {
  PAID: 'bg-success/10 text-success border-success/30',
  FINAL: 'bg-info/10 text-info border-info/30',
  UNPAID: 'bg-warning/10 text-warning border-warning/30',
  DRAFT: 'bg-muted text-muted-foreground border-muted',
  VOID: 'bg-destructive/10 text-destructive border-destructive/30',
  REFUNDED: 'bg-destructive/10 text-destructive border-destructive/30',
};

export default function InvoiceRegister() {
  const { data: invoices, isLoading } = useInvoices();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">Invoice Register</h1>
        <p className="text-muted-foreground mt-1">Complete list of invoices</p>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {invoices?.map(invoice => (
              <div key={invoice.id} className="p-4 bg-secondary/30 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Table #{invoice.table_number}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(invoice.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(statusStyles[invoice.status] || 'bg-muted text-muted-foreground')}
                  >
                    {invoice.status}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-sm mt-3">
                  <span className="text-muted-foreground">Items: {invoice.invoice_items?.length || 0}</span>
                  <span className="font-semibold">{formatCurrency(Number(invoice.total || 0))}</span>
                </div>
              </div>
            ))}
            {!invoices?.length && (
              <div className="text-sm text-muted-foreground">No invoices yet.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
