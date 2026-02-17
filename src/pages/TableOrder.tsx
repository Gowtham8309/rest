import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Search, ArrowLeft, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MenuItemCard } from '@/components/pos/MenuItemCard';
import { OrderCart } from '@/components/pos/OrderCart';
import { useMenuItems, useTable, useCreateOrder, useCreateOrderItem, useOrders, useDiscounts, useUpdateOrder } from '@/hooks/useSupabase';
import { useAuth } from '@/contexts/AuthContext';
import { OrderItem, MenuItem } from '@/types/restaurant';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const menuCategories = ['Appetizers', 'Mains', 'Pasta', 'Grills', 'Seafood', 'Salads', 'Desserts', 'Beverages'];

export default function TableOrder() {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [cartItems, setCartItems] = useState<OrderItem[]>([]);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [selectedDiscountId, setSelectedDiscountId] = useState<string>('');

  const { data: table, isLoading: tableLoading } = useTable(tableId!);
  const { data: menuItems, isLoading: menuLoading } = useMenuItems();
  const { data: orders } = useOrders();
  const { data: discounts } = useDiscounts();
  const createOrder = useCreateOrder();
  const createOrderItem = useCreateOrderItem();
  const updateOrder = useUpdateOrder();

  // Find existing order for this table
  useEffect(() => {
    if (orders && tableId) {
      const existingOrder = orders.find(order =>
        order.table_id === tableId &&
        ['pending', 'sent', 'cooking'].includes(order.status)
      );
      if (existingOrder) {
        setCurrentOrderId(existingOrder.id);
        if (existingOrder.discount_id) {
          setSelectedDiscountId(existingOrder.discount_id);
        }
        // Load existing order items
        if (existingOrder.order_items) {
          const orderItems: OrderItem[] = existingOrder.order_items.map(item => ({
            id: item.id,
            order_id: item.order_id,
            menu_item_id: item.menu_item_id,
            quantity: item.quantity,
            notes: item.notes,
            status: item.status as any,
            created_at: item.created_at,
            updated_at: item.updated_at,
            menu_items: item.menu_items as any
          }));
          setCartItems(orderItems);
        }
      }
    }
  }, [orders, tableId]);

  const filteredItems = useMemo(() => {
    if (!menuItems) return [];
    return menuItems.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) ||
        (item.tags && item.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase())));
      const matchesCategory = !selectedCategory || item.category === selectedCategory;
      return matchesSearch && matchesCategory && item.available;
    });
  }, [menuItems, search, selectedCategory]);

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

  const calculateDiscount = (items: OrderItem[], discount: any) => {
    if (!discount) return 0;
    const subtotal = items.reduce((sum, item) => {
      const price = item.menu_items?.price || 0;
      return sum + price * item.quantity;
    }, 0);

    let discountValue = 0;
    if (discount.type === 'percentage') {
      discountValue = subtotal * (Number(discount.value) / 100);
    } else if (discount.type === 'fixed') {
      discountValue = Number(discount.value);
    } else if (discount.type === 'category') {
      const categorySubtotal = items.reduce((sum, item) => {
        if ((item.menu_items?.category || '') === discount.category) {
          return sum + (item.menu_items?.price || 0) * item.quantity;
        }
        return sum;
      }, 0);
      discountValue = categorySubtotal * (Number(discount.value) / 100);
    } else if (discount.type === 'happy_hour') {
      discountValue = subtotal * (Number(discount.value) / 100);
    } else if (discount.type === 'bogo') {
      const buyQty = Number(discount.buy_qty || 0);
      const getQty = Number(discount.get_qty || 0);
      const unitPrices: number[] = [];
      items.forEach((item) => {
        const qty = Number(item.quantity || 0);
        const price = Number(item.menu_items?.price || 0);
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

  const selectedDiscount = discountCandidates.find((d: any) => d.id === selectedDiscountId);
  const discountAmount = calculateDiscount(cartItems, selectedDiscount);

  const handleSelectDiscount = async (discountId: string) => {
    setSelectedDiscountId(discountId);
    if (!currentOrderId) {
      if (discountId) toast.error('Add items before applying a discount');
      return;
    }

    if (!discountId) {
      await updateOrder.mutateAsync({
        id: currentOrderId,
        updates: { discount_id: null, discount_code: null, discount_type: null, discount_value: null },
      });
      return;
    }

    const discount = discountCandidates.find((d: any) => d.id === discountId);
    if (!discount) return;
    await updateOrder.mutateAsync({
      id: currentOrderId,
      updates: {
        discount_id: discount.id,
        discount_code: discount.code,
        discount_type: discount.type,
        discount_value: discount.value,
      },
    });
  };

  const handleAddItem = async (item: MenuItem, quantity = 1) => {
    try {
      let orderId = currentOrderId;

      // Create order if it doesn't exist
      if (!orderId) {
        const newOrder = await createOrder.mutateAsync({
          table_id: tableId!,
          status: 'pending',
          waiter_id: profile?.id || null
        });
        orderId = newOrder.id;
        setCurrentOrderId(orderId);
      }

      await supabase
        .from('tables')
        .update({ status: 'occupied', current_order_id: orderId })
        .eq('id', tableId!);

      // Add order item
      await createOrderItem.mutateAsync({
        order_id: orderId,
        menu_item_id: item.id,
        quantity,
        status: 'pending'
      });

      // Update local cart
      setCartItems(prev => [...prev, {
        id: `temp-${Date.now()}`, // Temporary ID until refetch
        order_id: orderId!,
        menu_item_id: item.id,
        quantity,
        status: 'pending',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        menu_items: item
      }]);

      toast.success(`Added ${item.name} to order`);
    } catch (error) {
      toast.error('Failed to add item to order');
      console.error(error);
    }
  };

  const handleUpdateQuantity = (itemId: string, delta: number) => {
    setCartItems(prev => prev
      .map(item => {
        if (item.id === itemId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : item;
        }
        return item;
      })
      .filter(item => item.quantity > 0)
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setCartItems(prev => prev.filter(item => item.id !== itemId));
  };

  const handleSendToKitchen = () => {
    setCartItems(prev => prev.map(item =>
      item.status === 'pending' ? { ...item, status: 'sent' as const } : item
    ));
    toast.success('Order sent to kitchen!');
  };

  const handleCancelOrder = async () => {
    if (!currentOrderId) return;
    const sentItems = cartItems.filter(item => item.status !== 'pending');
    if (sentItems.length > 0) {
      toast.error('Cannot cancel after sending to kitchen');
      return;
    }

    const confirmed = window.confirm('Cancel this order? This will remove all items.');
    if (!confirmed) return;

    try {
      const deleteItems = await supabase.from('order_items').delete().eq('order_id', currentOrderId);
      if (deleteItems.error) throw deleteItems.error;
      const deleteOrder = await supabase.from('orders').delete().eq('id', currentOrderId);
      if (deleteOrder.error) throw deleteOrder.error;
      const updateTable = await supabase
        .from('tables')
        .update({ status: 'available', current_order_id: null })
        .eq('id', tableId!);
      if (updateTable.error) throw updateTable.error;

      setCartItems([]);
      setCurrentOrderId(null);
      toast.success('Order canceled');
    } catch (error) {
      toast.error('Failed to cancel order');
      console.error(error);
    }
  };

  const handleCreateInvoice = () => {
    toast.success('Invoice created!');
    navigate('/invoices');
  };

  if (tableLoading || menuLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!table) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-red-500">Table not found</p>
          <Button onClick={() => navigate('/floor')} className="mt-4">
            Back to Floor Plan
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex">
      {/* Menu Section */}
      <div className="flex-1 flex flex-col bg-background">
        {/* Header */}
        <div className="p-4 border-b bg-card">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/floor')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">Table {table.number}</h1>
              <p className="text-sm text-muted-foreground">{table.capacity} seats â¢ {table.floor}</p>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="p-4 bg-card border-b space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search menu items or tags..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <Button
              variant={selectedCategory === null ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(null)}
              className={cn(selectedCategory === null && 'bg-gradient-warm')}
            >
              All
            </Button>
            {menuCategories.map(cat => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(cat)}
                className={cn(selectedCategory === cat && 'bg-gradient-warm')}
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        {/* Menu Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-4">
            {filteredItems.map(item => (
              <MenuItemCard
                key={item.id}
                item={item as any}
                onAdd={(qty) => handleAddItem(item as any, qty)}
              />
            ))}
          </div>
          {filteredItems.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>No items found</p>
              <p className="text-sm">Try adjusting your search or filters</p>
            </div>
          )}
        </div>
      </div>

      {/* Cart Section */}
      <div className="w-96 border-l bg-card">
        <OrderCart
          tableNumber={table.number}
          items={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onSendToKitchen={handleSendToKitchen}
          onCreateInvoice={handleCreateInvoice}
          onCancelOrder={handleCancelOrder}
          canCancel={cartItems.every(item => item.status === 'pending') && cartItems.length > 0}
          showDiscount={profile?.role === 'waiter'}
          discountOptions={discountCandidates.map((d: any) => ({
            id: d.id,
            label: `${d.code} (${d.type.replace('_', ' ')})`,
          }))}
          selectedDiscountId={selectedDiscountId}
          onSelectDiscount={handleSelectDiscount}
          discountAmount={discountAmount}
        />
      </div>
    </div>
  );
}
