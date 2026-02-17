import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'

// Generic hooks
export function useSupabaseQuery<T>(
  queryKey: string[],
  queryFn: () => Promise<{ data: T | null; error: any }>
) {
  return useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await queryFn()
      if (error) throw error
      return data
    },
  })
}

export function useSupabaseMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<{ data: TData | null; error: any }>,
  options?: {
    onSuccess?: (data: TData | null) => void
    invalidateQueries?: string[][]
  }
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: TVariables) => {
      const { data, error } = await mutationFn(variables)
      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      options?.onSuccess?.(data)
      options?.invalidateQueries?.forEach(queryKey => {
        queryClient.invalidateQueries({ queryKey })
      })
    },
  })
}

// Tables hooks
export function useTables() {
  return useQuery({
    queryKey: ['tables'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tables').select('*').order('number')
      if (error) throw error
      return data
    },
  })
}

export function useTable(id: string) {
  return useQuery({
    queryKey: ['tables', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('tables').select('*').eq('id', id).single()
      if (error) throw error
      return data
    },
    enabled: !!id,
  })
}

export function useUpdateTable() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase.from('tables').update(variables.updates).eq('id', variables.id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] })
    },
  })
}

// Reservations hooks
export function useReservations() {
  return useQuery({
    queryKey: ['table_reservations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('table_reservations')
        .select('*')
        .order('reserved_start', { ascending: true })
      if (error) throw error
      return data
    },
  })
}

export function useCreateReservation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (reservation: any) => {
      const { data, error } = await supabase.from('table_reservations').insert(reservation).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['table_reservations'] })
      queryClient.invalidateQueries({ queryKey: ['tables'] })
    },
  })
}

export function useUpdateReservation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase
        .from('table_reservations')
        .update(variables.updates)
        .eq('id', variables.id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['table_reservations'] })
      queryClient.invalidateQueries({ queryKey: ['tables'] })
    },
  })
}

// Menu items hooks
export function useMenuItems() {
  return useQuery({
    queryKey: ['menu_items'],
    queryFn: async () => {
      const { data, error } = await supabase.from('menu_items').select('*').order('category').order('name')
      if (error) throw error
      return data
    },
  })
}

export function useMenuItem(id: string) {
  return useQuery({
    queryKey: ['menu_items', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('menu_items').select('*').eq('id', id).single()
      if (error) throw error
      return data
    },
    enabled: !!id,
  })
}

export function useCreateMenuItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (item: any) => {
      const { data, error } = await supabase.from('menu_items').insert(item).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu_items'] })
    },
  })
}

export function useUpdateMenuItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase.from('menu_items').update(variables.updates).eq('id', variables.id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu_items'] })
    },
  })
}

export function useDeleteMenuItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('menu_items').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu_items'] })
    },
  })
}

// Profiles hooks
export function useProfiles() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('full_name')
      if (error) throw error
      return data
    },
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase.from('profiles').update(variables.updates).eq('id', variables.id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] })
    },
  })
}

// Orders hooks
export function useOrders() {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            menu_items (*)
          ),
          tables (*),
          profiles (*)
        `)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ['orders', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            menu_items (*)
          ),
          tables (*)
        `)
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!id,
  })
}

export function useCreateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (order: any) => {
      const { data, error } = await supabase.from('orders').insert(order).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['tables'] })
    },
  })
}

export function useUpdateOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase.from('orders').update(variables.updates).eq('id', variables.id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}

// Order items hooks
export function useCreateOrderItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (item: any) => {
      const { data, error } = await supabase.from('order_items').insert(item).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}

export function useUpdateOrderItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase.from('order_items').update(variables.updates).eq('id', variables.id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}

export function useDeleteOrderItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('order_items').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}

// Invoices hooks
export function useInvoices() {
  return useQuery({
    queryKey: ['invoices'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invoices')
        .select(`
          *,
          invoice_items (
            *,
            menu_items (*)
          )
        `)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useCreateInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (invoice: any) => {
      const { data, error } = await supabase.from('invoices').insert(invoice).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
    },
  })
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase.from('invoices').update(variables.updates).eq('id', variables.id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
    },
  })
}

// Stock items hooks
export function useStockItems() {
  return useQuery({
    queryKey: ['stock_items'],
    queryFn: async () => {
      const { data, error } = await supabase.from('stock_items').select('*').order('name')
      if (error) throw error
      return data
    },
  })
}

export function useCreateStockItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (item: any) => {
      const { data, error } = await supabase.from('stock_items').insert(item).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock_items'] })
    },
  })
}

export function useUpdateStockItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase.from('stock_items').update(variables.updates).eq('id', variables.id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock_items'] })
    },
  })
}

// Stock movements hooks
export function useStockMovements() {
  return useQuery({
    queryKey: ['stock_movements'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stock_movements')
        .select('*, stock_items (*)')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

// Vendors hooks
export function useVendors() {
  return useQuery({
    queryKey: ['vendors'],
    queryFn: async () => {
      const { data, error } = await supabase.from('vendors').select('*').order('name')
      if (error) throw error
      return data
    },
  })
}

export function useCreateVendor() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (vendor: any) => {
      const { data, error } = await supabase.from('vendors').insert(vendor).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] })
    },
  })
}

// Discounts hooks
export function useDiscounts() {
  return useQuery({
    queryKey: ['discounts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('discounts').select('*').order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

// Feedback summary hooks
export function useFeedbackSummary() {
  return useQuery({
    queryKey: ['feedback_summaries', 'latest'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('feedback_summaries')
        .select('*')
        .order('summary_date', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}


export function useCreateDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (discount: any) => {
      const { data, error } = await supabase.from('discounts').insert(discount).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discounts'] })
    },
  })
}

export function useUpdateDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (variables: { id: string; updates: any }) => {
      const { data, error } = await supabase.from('discounts').update(variables.updates).eq('id', variables.id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discounts'] })
    },
  })
}

export function useDeleteDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('discounts').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discounts'] })
    },
  })
}

// Purchase orders hooks
export function usePurchaseOrders() {
  return useQuery({
    queryKey: ['purchase_orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_orders')
        .select(`
          *,
          purchase_order_items (*),
          vendors (*)
        `)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}
