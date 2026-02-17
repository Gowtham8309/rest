import { useMemo, useState } from 'react';
import { Search, Download, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { InvoiceCard } from '@/components/invoices/InvoiceCard';
import { useDiscounts, useInvoices, useProfiles, useUpdateDiscount, useUpdateInvoice } from '@/hooks/useSupabase';
import { InvoiceStatus, Invoice } from '@/types/restaurant';
import { cn, formatCurrency } from '@/lib/utils';
import { toast } from 'sonner';

type DiscountType = 'percentage' | 'fixed' | 'bogo' | 'happy_hour' | 'category';

export default function Invoices() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<'today' | 'last7' | 'thisMonth' | 'all'>('last7');
  const [cashierFilter, setCashierFilter] = useState<string>('all');
  const { data: invoices, isLoading } = useInvoices();
  const { data: profiles, isLoading: profilesLoading } = useProfiles();
  const { data: discounts } = useDiscounts();
  const updateInvoice = useUpdateInvoice();
  const updateDiscount = useUpdateDiscount();
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedDiscountId, setSelectedDiscountId] = useState<string>('');

  const statuses: (InvoiceStatus | 'all')[] = ['all', 'DRAFT', 'FINAL', 'PAID', 'UNPAID', 'VOID', 'REFUNDED'];

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLast7 = new Date(startOfToday);
  startOfLast7.setDate(startOfLast7.getDate() - 6);

  const inDateRange = (createdAt: string) => {
    const created = new Date(createdAt);
    if (dateFilter === 'today') return created >= startOfToday;
    if (dateFilter === 'last7') return created >= startOfLast7;
    if (dateFilter === 'thisMonth') return created >= startOfMonth;
    return true;
  };

  const filteredInvoices = (invoices as Invoice[] | undefined)?.filter(inv => {
    const matchesSearch = inv.id.toLowerCase().includes(search.toLowerCase()) ||
      inv.table_number.toString().includes(search);
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    const matchesDate = inDateRange(inv.created_at);
    const matchesCashier = cashierFilter === 'all' || inv.cashier_id === cashierFilter;
    return matchesSearch && matchesStatus && matchesDate && matchesCashier;
  }) || [];

  const handleView = (invoiceId: string) => {
    toast.info(`Viewing invoice ${invoiceId}`);
  };

  const handlePrint = (invoiceId: string) => {
    toast.success(`Printing invoice ${invoiceId}`);
  };

  const handleVoid = (invoiceId: string) => {
    toast.warning(`Void request for ${invoiceId} - pending manager approval`);
  };

  const handleRefund = (invoiceId: string) => {
    toast.warning(`Refund request for ${invoiceId} - pending manager approval`);
  };

  const discountCandidates = useMemo(() => {
    const now = new Date();
    return (discounts || []).filter((d: any) => {
      if (!d.active) return false;
      const starts = d.valid_from ? new Date(d.valid_from) : null;
      const ends = d.valid_until ? new Date(d.valid_until) : null;
      if (starts && now < starts) return false;
      if (ends && now > ends) return false;
      if (d.usage_limit && d.usage_count >= d.usage_limit) return false;
      return true;
    });
  }, [discounts]);

  const getInvoiceSubtotal = (invoice: Invoice) => {
    if (invoice.subtotal && Number(invoice.subtotal) > 0) return Number(invoice.subtotal);
    return (invoice.invoice_items || []).reduce((sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0), 0);
  };

  const calculateDiscount = (invoice: Invoice, discount: any) => {
    const subtotal = getInvoiceSubtotal(invoice);
    const type = discount.type as DiscountType;
    let discountValue = 0;

    if (type === 'percentage') {
      discountValue = subtotal * (Number(discount.value) / 100);
    } else if (type === 'fixed') {
      discountValue = Number(discount.value);
    } else if (type === 'category') {
      const categorySubtotal = (invoice.invoice_items || []).reduce((sum, item) => {
        if ((item.menu_items?.category || '') === discount.category) {
          return sum + Number(item.price || 0) * Number(item.quantity || 0);
        }
        return sum;
      }, 0);
      discountValue = categorySubtotal * (Number(discount.value) / 100);
    } else if (type === 'happy_hour') {
      discountValue = subtotal * (Number(discount.value) / 100);
    } else if (type === 'bogo') {
      const buyQty = Number(discount.buy_qty || 0);
      const getQty = Number(discount.get_qty || 0);
      const unitPrices: number[] = [];
      (invoice.invoice_items || []).forEach((item) => {
        const qty = Number(item.quantity || 0);
        const price = Number(item.price || 0);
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

  const openDiscountDialog = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setSelectedDiscountId('');
    setDiscountDialogOpen(true);
  };

  const applyDiscount = async () => {
    if (!selectedInvoice || !selectedDiscountId) {
      toast.error('Select a discount first');
      return;
    }
    const discount = discountCandidates.find((d: any) => d.id === selectedDiscountId);
    if (!discount) {
      toast.error('Discount not found');
      return;
    }

    const subtotal = getInvoiceSubtotal(selectedInvoice);
    const discountAmount = calculateDiscount(selectedInvoice, discount);
    if (discountAmount <= 0) {
      toast.error('Discount does not apply to this invoice');
      return;
    }
    const total = Math.max(0, subtotal - discountAmount + Number(selectedInvoice.tip || 0));

    try {
      await updateInvoice.mutateAsync({
        id: selectedInvoice.id,
        updates: {
          subtotal,
          discount: discountAmount,
          discount_type: discount.type === 'percentage' ? 'percentage' : 'fixed',
          coupon_code: discount.code,
          total,
        },
      });
      await updateDiscount.mutateAsync({
        id: discount.id,
        updates: { usage_count: Number(discount.usage_count || 0) + 1 },
      });
      toast.success('Discount applied');
      setDiscountDialogOpen(false);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to apply discount');
    }
  };

  if (isLoading || profilesLoading) {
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
          <h1 className="text-3xl font-display font-bold">Invoice History</h1>
          <p className="text-muted-foreground mt-1">View and manage all invoices</p>
        </div>
        <Button variant="outline">
          <Download className="w-4 h-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by invoice ID or table..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={dateFilter} onValueChange={(value) => setDateFilter(value as typeof dateFilter)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Date range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="last7">Last 7 Days</SelectItem>
            <SelectItem value="thisMonth">This Month</SelectItem>
            <SelectItem value="all">All Time</SelectItem>
          </SelectContent>
        </Select>
        <Select value={cashierFilter} onValueChange={setCashierFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Cashier" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Cashiers</SelectItem>
            {(profiles || []).map(profile => (
              <SelectItem key={profile.id} value={profile.id}>
                {profile.full_name || profile.email}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2 overflow-x-auto">
          {statuses.map(status => (
            <Button
              key={status}
              variant={statusFilter === status ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(status)}
              className={cn(
                'whitespace-nowrap',
                statusFilter === status && 'bg-gradient-warm'
              )}
            >
              {status === 'all' ? 'All' : status}
            </Button>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {statuses.filter(s => s !== 'all').map(status => {
          const count = filteredInvoices.filter(i => i.status === status).length || 0;
          const total = filteredInvoices
            .filter(i => i.status === status)
            .reduce((sum, i) => sum + Number(i.total), 0) || 0;
          return (
            <div key={status} className="p-4 rounded-lg bg-card border">
              <p className="text-xs text-muted-foreground mb-1">{status}</p>
              <p className="text-xl font-bold">{count}</p>
              <p className="text-sm text-muted-foreground">{formatCurrency(total)}</p>
            </div>
          );
        })}
      </div>

      {/* Invoice Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredInvoices.map(invoice => (
          <InvoiceCard
            key={invoice.id}
            invoice={invoice}
            onView={() => handleView(invoice.id)}
            onPrint={() => handlePrint(invoice.id)}
            onVoid={() => handleVoid(invoice.id)}
            onRefund={() => handleRefund(invoice.id)}
            onApplyDiscount={() => openDiscountDialog(invoice)}
          />
        ))}
      </div>

      {filteredInvoices.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p>No invoices found</p>
          <p className="text-sm">Try adjusting your search or filters</p>
        </div>
      )}

      <Dialog open={discountDialogOpen} onOpenChange={setDiscountDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Apply Discount</DialogTitle>
          </DialogHeader>
          {selectedInvoice ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border/60 bg-secondary/30 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span>Invoice #{selectedInvoice.id.slice(0, 8)}</span>
                  <span>Table {selectedInvoice.table_number}</span>
                </div>
                <div className="mt-2 text-muted-foreground">
                  Subtotal: {formatCurrency(getInvoiceSubtotal(selectedInvoice))}
                </div>
              </div>

              <Select value={selectedDiscountId} onValueChange={setSelectedDiscountId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select discount" />
                </SelectTrigger>
                <SelectContent>
                  {discountCandidates.length === 0 && (
                    <SelectItem value="none" disabled>
                      No active discounts
                    </SelectItem>
                  )}
                  {discountCandidates.map((discount: any) => (
                    <SelectItem key={discount.id} value={discount.id}>
                      {discount.code} — {discount.description}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedDiscountId && (() => {
                const discount = discountCandidates.find((d: any) => d.id === selectedDiscountId);
                if (!discount) return null;
                const discountAmount = calculateDiscount(selectedInvoice, discount);
                const total = Math.max(0, getInvoiceSubtotal(selectedInvoice) - discountAmount + Number(selectedInvoice.tip || 0));
                return (
                  <div className="rounded-lg border border-border/60 bg-secondary/30 p-4 text-sm">
                    <div className="flex items-center justify-between">
                      <span>Discount</span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between font-semibold">
                      <span>New Total</span>
                      <span>{formatCurrency(total)}</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <p className="text-muted-foreground">Select an invoice to apply discount.</p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscountDialogOpen(false)}>
              Cancel
            </Button>
            <Button className="bg-gradient-warm hover:opacity-90" onClick={applyDiscount}>
              Apply Discount
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
