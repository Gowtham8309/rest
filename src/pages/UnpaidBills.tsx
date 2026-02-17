import { AlertCircle, Clock, DollarSign, Phone, CheckCircle, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useInvoices, useUpdateInvoice, useTables, useUpdateTable } from '@/hooks/useSupabase';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';

export default function UnpaidBills() {
  const { data: invoices, isLoading } = useInvoices();
  const { data: tables } = useTables();
  const updateInvoice = useUpdateInvoice();
  const updateTable = useUpdateTable();
  
  const unpaidInvoices = invoices?.filter(inv => inv.status === 'UNPAID') || [];
  const totalUnpaid = unpaidInvoices.reduce((sum, inv) => sum + Number(inv.total), 0);

  const handleMarkPaid = async (invoiceId: string, tableNumber: number) => {
    try {
      await updateInvoice.mutateAsync({
        id: invoiceId,
        updates: { status: 'PAID', paid_at: new Date().toISOString() }
      });

      const table = tables?.find(t => t.number === tableNumber);
      if (table) {
        await updateTable.mutateAsync({
          id: table.id,
          updates: { status: 'available', current_order_id: null }
        });
      }

      toast.success(`Invoice ${invoiceId} marked as paid`);
    } catch (error) {
      toast.error('Failed to mark invoice as paid');
      console.error(error);
    }
  };

  const handleSendReminder = (invoiceId: string) => {
    toast.info(`Reminder sent for invoice ${invoiceId}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Unpaid Bills</h1>
          <p className="text-muted-foreground mt-1">Track and collect outstanding payments</p>
        </div>
        <Card className="px-6 py-3 bg-warning/10 border-warning/30">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-warning" />
            <div>
              <p className="text-sm text-muted-foreground">Total Outstanding</p>
              <p className="text-2xl font-bold text-warning">{formatCurrency(totalUnpaid)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Unpaid Bills List */}
      <div className="space-y-4">
        {unpaidInvoices.length > 0 ? (
          unpaidInvoices.map(invoice => (
            <Card key={invoice.id} className="glass-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-warning/10 flex items-center justify-center">
                      <DollarSign className="w-7 h-7 text-warning" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">Invoice #{invoice.id.slice(0, 8)}</h3>
                        <Badge className="bg-warning/10 text-warning">UNPAID</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">Table {invoice.table_number} • {invoice.invoice_items?.length || 0} items</p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(invoice.created_at).toLocaleDateString()} at {new Date(invoice.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-warning">{formatCurrency(Number(invoice.total))}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSendReminder(invoice.id)}
                      >
                        <Phone className="w-4 h-4 mr-1" />
                        Remind
                      </Button>
                      <Button
                        size="sm"
                        className="bg-success hover:bg-success/90"
                        onClick={() => handleMarkPaid(invoice.id, invoice.table_number)}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Mark Paid
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Items Preview */}
                {invoice.invoice_items && invoice.invoice_items.length > 0 && (
                  <div className="mt-4 pt-4 border-t">
                    <p className="text-sm font-medium mb-2">Items</p>
                    <div className="flex flex-wrap gap-2">
                      {invoice.invoice_items.map(item => (
                        <Badge key={item.id} variant="secondary">
                          {item.quantity}× {item.menu_items?.name || 'Item'}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="glass-card">
            <CardContent className="p-12 text-center">
              <CheckCircle className="w-16 h-16 mx-auto text-success mb-4" />
              <h3 className="text-xl font-semibold">All Caught Up!</h3>
              <p className="text-muted-foreground">No unpaid bills at the moment</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
