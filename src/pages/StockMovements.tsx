import { Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useStockMovements } from '@/hooks/useSupabase';
import { cn } from '@/lib/utils';

const typeStyles: Record<string, string> = {
  IN: 'bg-success/10 text-success border-success/30',
  OUT: 'bg-warning/10 text-warning border-warning/30',
  WASTAGE: 'bg-destructive/10 text-destructive border-destructive/30',
  ADJUST: 'bg-info/10 text-info border-info/30',
};

export default function StockMovements() {
  const { data: movements, isLoading } = useStockMovements();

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
        <h1 className="text-3xl font-display font-bold">Stock Movements</h1>
        <p className="text-muted-foreground mt-1">Inventory ledger of all stock changes</p>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Recent Movements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {movements?.map(movement => (
              <div key={movement.id} className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{movement.stock_items?.name || 'Unknown Item'}</span>
                    <Badge variant="outline" className={cn(typeStyles[movement.type] || 'bg-muted text-muted-foreground')}>
                      {movement.type}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {movement.reason || 'No reason provided'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{movement.quantity} {movement.stock_items?.unit || ''}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(movement.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
            {!movements?.length && (
              <div className="text-sm text-muted-foreground">No stock movements yet.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
