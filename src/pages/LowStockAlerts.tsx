import { AlertTriangle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useStockItems } from '@/hooks/useSupabase';
import { cn, formatCurrency } from '@/lib/utils';

export default function LowStockAlerts() {
  const { data: stockItems, isLoading } = useStockItems();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const lowStockItems = stockItems?.filter(item => Number(item.current_stock) < Number(item.min_stock)) || [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">Low Stock Alerts</h1>
        <p className="text-muted-foreground mt-1">Items below minimum stock levels</p>
      </div>

      <Card className="border-warning/50 bg-warning/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-warning">
            <AlertTriangle className="w-5 h-5" />
            Low Stock Items
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lowStockItems.map(item => (
              <div key={item.id} className="p-4 bg-card rounded-lg border">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{item.name}</span>
                  <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">
                    Low
                  </Badge>
                </div>
                <div className="space-y-2">
                  <Progress
                    value={(Number(item.current_stock) / Number(item.min_stock)) * 100}
                    className={cn('h-2 bg-warning/20')}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{item.current_stock} {item.unit}</span>
                    <span>Min: {item.min_stock} {item.unit}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3 text-sm">
                  <span className="text-muted-foreground">Unit price</span>
                  <span className="font-semibold">{formatCurrency(Number(item.price))}</span>
                </div>
                <Button size="sm" variant="outline" className="w-full mt-3">
                  Create PO
                </Button>
              </div>
            ))}
            {!lowStockItems.length && (
              <div className="text-sm text-muted-foreground">No low stock items.</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
