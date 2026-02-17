import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { MenuItem } from '@/types/restaurant';
import { cn, formatCurrency } from '@/lib/utils';

interface MenuItemCardProps {
  item: MenuItem;
  onAdd: (quantity: number) => void;
}

export function MenuItemCard({ item, onAdd }: MenuItemCardProps) {
  const [quantity, setQuantity] = useState(1);

  const handleAdd = () => {
    onAdd(quantity);
    setQuantity(1);
  };

  return (
    <div
      className={cn(
        'menu-item-card group',
        !item.available && 'opacity-50 pointer-events-none'
      )}
    >
      <div className="grid gap-4">
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h4 className="font-semibold text-foreground truncate">{item.name}</h4>
              <p className="text-sm text-muted-foreground line-clamp-2">{item.description}</p>
            </div>
            <span className="text-lg font-bold text-primary whitespace-nowrap">{formatCurrency(item.price)}</span>
          </div>
          <div className="flex flex-wrap gap-1 mt-2">
            {item.tags.slice(0, 3).map(tag => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
          <div className="flex items-center gap-3 mt-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Qty</span>
              <input
                type="number"
                min={1}
                max={99}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
                className="w-16 h-9 rounded-md border border-input bg-background px-2 text-sm"
              />
            </div>
            <button
              className="h-9 px-4 rounded-full bg-primary text-primary-foreground flex items-center gap-2 text-sm font-medium hover:opacity-90 transition-all"
              onClick={handleAdd}
            >
              <Plus className="w-4 h-4" />
              Add to cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
