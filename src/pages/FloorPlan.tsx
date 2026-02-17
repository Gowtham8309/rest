import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TableCard } from '@/components/pos/TableCard';
import { WeatherWidget } from '@/components/widgets/WeatherWidget';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTables, useOrders, useUpdateTable, useInvoices, useReservations, useCreateReservation, useUpdateReservation } from '@/hooks/useSupabase';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { Table } from '@/types/restaurant';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const floors = ['Ground Floor', 'First Floor', 'Terrace'];

export default function FloorPlan() {
  const [selectedFloor, setSelectedFloor] = useState(floors[0]);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [reservationForm, setReservationForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    customerName: '',
    customerPhone: '',
    partySize: ''
  });
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { data: tables, isLoading, error } = useTables();
  const { data: orders } = useOrders();
  const { data: invoices } = useInvoices();
  const { data: reservations } = useReservations();
  const createReservation = useCreateReservation();
  const updateReservation = useUpdateReservation();
  const updateTable = useUpdateTable();
  const canManageTables = ['manager', 'admin'].includes(profile?.role || '');


  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-500">Error loading tables</p>
          <p className="text-sm text-muted-foreground">{error.message}</p>
        </div>
      </div>
    );
  }

  const floorTables = (tables as Table[] | undefined)?.filter(t => t.floor === selectedFloor) || [];

  useEffect(() => {
    if (!tables || !orders) return;

    const activeTableIds = new Set(
      orders
        .filter(o => ['pending', 'sent', 'cooking', 'ready'].includes(o.status))
        .filter(o => (o.order_items?.length || 0) > 0)
        .map(o => o.table_id)
    );

    tables.forEach((table) => {
      const hasActiveOrder = activeTableIds.has(table.id);

      if (hasActiveOrder && table.status !== 'occupied') {
        updateTable.mutate({
          id: table.id,
          updates: { status: 'occupied', current_order_id: table.current_order_id || null }
        });
        return;
      }

      if (!hasActiveOrder && table.status === 'occupied') {
        updateTable.mutate({
          id: table.id,
          updates: { status: 'available', current_order_id: null }
        });
      }
    });
  }, [tables, orders, updateTable]);

  useEffect(() => {
    if (!canManageTables || !reservations || !tables) return;
    const now = new Date();
    const expired = reservations.filter((r: any) => r.status === 'reserved' && new Date(r.reserved_end) < now);
    if (expired.length === 0) return;
    expired.forEach((r: any) => {
      updateReservation.mutate({ id: r.id, updates: { status: 'completed' } });
      const table = tables.find((t: any) => t.id === r.table_id);
      if (table && table.status === 'reserved') {
        updateTable.mutate({ id: table.id, updates: { status: 'available' } });
      }
    });
  }, [canManageTables, reservations, tables, updateReservation, updateTable]);

  useEffect(() => {
    if (!canManageTables) return;
    const today = new Date().toISOString().split('T')[0];
    const lastReset = localStorage.getItem('tables-reset-date');
    if (lastReset === today) return;

    const resetTables = async () => {
      await supabase
        .from('tables')
        .update({ status: 'available', current_order_id: null })
        .neq('status', 'available');
      localStorage.setItem('tables-reset-date', today);
    };

    resetTables().catch((error) => {
      console.error('Failed to reset tables for new day', error);
    });
  }, [canManageTables]);

  const stats = {
    available: floorTables.filter(t => t.status === 'available').length,
    occupied: floorTables.filter(t => t.status === 'occupied').length,
    reserved: floorTables.filter(t => t.status === 'reserved').length,
  };

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const tomorrow = new Date(todayStart);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const paymentStatusByTable: Record<number, 'PAID' | 'UNPAID'> = {};
  (invoices || [])
    .filter((inv) => {
      const created = new Date(inv.created_at);
      return created >= todayStart && created < tomorrow;
    })
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .forEach((inv) => {
      if (inv.status === 'PAID') {
        paymentStatusByTable[inv.table_number] = 'PAID';
      } else if (['UNPAID', 'FINAL', 'DRAFT'].includes(inv.status)) {
        paymentStatusByTable[inv.table_number] = 'UNPAID';
      }
    });

  const selectedTable = (tables as Table[] | undefined)?.find(t => t.id === selectedTableId) || null;
  const activeReservation = reservations?.find((r: any) => r.table_id === selectedTable?.id && r.status === 'reserved' && new Date(r.reserved_end) >= new Date()) || null;

  const handleTableClick = (tableId: string) => {
    if (canManageTables) {
      setSelectedTableId(prev => (prev === tableId ? null : tableId));
      return;
    }
    navigate(`/table/${tableId}`);
  };

  const handleReserve = () => {
    if (!selectedTable || selectedTable.status !== 'available') return;
    setReservationOpen(true);
  };

  const handleConfirmReserve = async () => {
    if (!selectedTable) return;
    if (!reservationForm.date || !reservationForm.startTime || !reservationForm.endTime) return;
    if (!reservationForm.customerName || !reservationForm.customerPhone || !reservationForm.partySize) return;

    const start = new Date(`${reservationForm.date}T${reservationForm.startTime}`);
    const end = new Date(`${reservationForm.date}T${reservationForm.endTime}`);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) return;

    await createReservation.mutateAsync({
      table_id: selectedTable.id,
      customer_name: reservationForm.customerName,
      customer_phone: reservationForm.customerPhone,
      party_size: Number(reservationForm.partySize),
      reserved_start: start.toISOString(),
      reserved_end: end.toISOString(),
      status: 'reserved'
    });

    updateTable.mutate({
      id: selectedTable.id,
      updates: { status: 'reserved' }
    });

    setReservationOpen(false);
    setReservationForm({
      date: '',
      startTime: '',
      endTime: '',
      customerName: '',
      customerPhone: '',
      partySize: ''
    });
  };

  const handleUnreserve = () => {
    if (!selectedTable || selectedTable.status !== 'reserved') return;
    if (activeReservation) {
      updateReservation.mutate({ id: activeReservation.id, updates: { status: 'cancelled' } });
    }
    updateTable.mutate({
      id: selectedTable.id,
      updates: { status: 'available' }
    });
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Floor & Tables</h1>
          <p className="text-muted-foreground mt-1">Manage seating and take orders</p>
        </div>
        <WeatherWidget compact />
      </div>

      {/* Floor Tabs */}
      <div className="flex items-center gap-4">
        <div className="flex bg-muted rounded-lg p-1">
          {floors.map(floor => (
            <button
              key={floor}
              onClick={() => setSelectedFloor(floor)}
              className={cn(
                'px-4 py-2 rounded-md text-sm font-medium transition-all',
                selectedFloor === floor
                  ? 'bg-card shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {floor}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <Badge variant="outline" className="table-available">
            {stats.available} Available
          </Badge>
          <Badge variant="outline" className="table-occupied">
            {stats.occupied} Occupied
          </Badge>
          <Badge variant="outline" className="table-reserved">
            {stats.reserved} Reserved
          </Badge>
        </div>
      </div>

      {/* Tables Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {floorTables.map(table => (
          <TableCard
            key={table.id}
            table={table}
            onClick={() => handleTableClick(table.id)}
            selected={table.id === selectedTableId}
            paymentStatus={paymentStatusByTable[table.number] || null}
          />
        ))}
      </div>

      {/* Quick Actions */}
      <div className="flex items-center justify-center gap-4 pt-6 border-t">
        {canManageTables && selectedTable && (
          <Button variant="outline" size="lg" onClick={() => navigate(`/table/${selectedTable.id}`)}>
            Open Table #{selectedTable.number}
          </Button>
        )}
        <Button
          variant="outline"
          size="lg"
          disabled={!canManageTables || !selectedTable || selectedTable.status !== 'available'}
          title={canManageTables ? '' : 'Managers only'}
          onClick={handleReserve}
        >
          Reserve Table
        </Button>
        <Button
          variant="outline"
          size="lg"
          disabled={!canManageTables || !selectedTable || selectedTable.status !== 'reserved'}
          title={canManageTables ? '' : 'Managers only'}
          onClick={handleUnreserve}
        >
          Unreserve Table
        </Button>
      </div>

      <Dialog open={reservationOpen} onOpenChange={setReservationOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reserve Table {selectedTable ? `#${selectedTable.number}` : ''}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="res-date">Reservation date</Label>
              <Input id="res-date" type="date" value={reservationForm.date} onChange={(e) => setReservationForm((prev) => ({ ...prev, date: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="res-start">Start time</Label>
                <Input id="res-start" type="time" value={reservationForm.startTime} onChange={(e) => setReservationForm((prev) => ({ ...prev, startTime: e.target.value }))} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="res-end">End time</Label>
                <Input id="res-end" type="time" value={reservationForm.endTime} onChange={(e) => setReservationForm((prev) => ({ ...prev, endTime: e.target.value }))} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="res-name">Customer name</Label>
              <Input id="res-name" value={reservationForm.customerName} onChange={(e) => setReservationForm((prev) => ({ ...prev, customerName: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="res-phone">Customer phone</Label>
              <Input id="res-phone" value={reservationForm.customerPhone} onChange={(e) => setReservationForm((prev) => ({ ...prev, customerPhone: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="res-party">Party size</Label>
              <Input id="res-party" type="number" min="1" value={reservationForm.partySize} onChange={(e) => setReservationForm((prev) => ({ ...prev, partySize: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReservationOpen(false)}>Cancel</Button>
            <Button
              onClick={handleConfirmReserve}
              disabled={!reservationForm.date || !reservationForm.startTime || !reservationForm.endTime || !reservationForm.customerName || !reservationForm.customerPhone || !reservationForm.partySize}
            >
              Confirm Reservation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
