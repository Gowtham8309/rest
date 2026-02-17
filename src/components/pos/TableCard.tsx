import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Table, TableStatus } from '@/types/restaurant';

interface TableCardProps {
  table: Table;
  onClick: () => void;
  selected?: boolean;
  paymentStatus?: 'PAID' | 'UNPAID' | null;
}

const statusConfig: Record<TableStatus, { class: string; label: string }> = {
  available: { class: 'table-available', label: 'Available' },
  occupied: { class: 'table-occupied', label: 'Occupied' },
  reserved: { class: 'table-reserved', label: 'Reserved' },
  cleaning: { class: 'bg-muted border-muted-foreground/30 text-muted-foreground', label: 'Cleaning' },
};

export function TableCard({ table, onClick, selected, paymentStatus }: TableCardProps) {
  const config = statusConfig[table.status];

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full aspect-square rounded-xl border-2 p-4 flex flex-col items-center justify-center gap-2 transition-all duration-200 hover:scale-105 hover:shadow-lg',
        config.class,
        selected && 'ring-2 ring-primary ring-offset-2 ring-offset-background'
      )}
    >
      <span className="text-3xl font-bold">{table.number}</span>
      <span className="text-xs font-medium uppercase tracking-wide">{config.label}</span>
      {table.status === 'occupied' && paymentStatus && (
        <span
          className={cn(
            'text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full',
            paymentStatus === 'PAID'
              ? 'bg-success/20 text-success'
              : 'bg-warning/20 text-warning'
          )}
        >
          {paymentStatus}
        </span>
      )}
      
      {table.status === 'occupied' && (
        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
          <Clock className="w-3 h-3" />
          <span>In service</span>
        </div>
      )}
    </button>
  );
}
