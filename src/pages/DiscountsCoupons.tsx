import { useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCreateDiscount, useDeleteDiscount, useDiscounts, useUpdateDiscount } from '@/hooks/useSupabase'
import { toast } from 'sonner'

type DiscountType = 'percentage' | 'fixed' | 'bogo' | 'happy_hour' | 'category'

const typeOptions: { value: DiscountType; label: string }[] = [
  { value: 'percentage', label: 'Percentage Off' },
  { value: 'fixed', label: 'Fixed Amount Off' },
  { value: 'bogo', label: 'BOGO' },
  { value: 'happy_hour', label: 'Happy Hour' },
  { value: 'category', label: 'Category Discount' },
]

const parseNumber = (value: string) => {
  if (!value) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

const toISOString = (value: string) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export default function DiscountsCoupons() {
  const { data: discounts, isLoading } = useDiscounts()
  const createDiscount = useCreateDiscount()
  const updateDiscount = useUpdateDiscount()
  const deleteDiscount = useDeleteDiscount()

  const [form, setForm] = useState({
    code: '',
    description: '',
    type: 'percentage' as DiscountType,
    value: '',
    minBill: '',
    maxDiscount: '',
    usageLimit: '',
    usageLimitPerDay: '',
    usageLimitPerCustomer: '',
    validFrom: '',
    validUntil: '',
    category: '',
    buyQty: '',
    getQty: '',
    startTime: '',
    endTime: '',
    active: true,
  })

  const resetForm = () =>
    setForm({
      code: '',
      description: '',
      type: 'percentage',
      value: '',
      minBill: '',
      maxDiscount: '',
      usageLimit: '',
      usageLimitPerDay: '',
      usageLimitPerCustomer: '',
      validFrom: '',
      validUntil: '',
      category: '',
      buyQty: '',
      getQty: '',
      startTime: '',
      endTime: '',
      active: true,
    })

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const value = form.type === 'bogo' ? 0 : parseNumber(form.value) ?? 0
    if (!form.code.trim() || !form.description.trim()) {
      toast.error('Code and description are required')
      return
    }
    if (form.type === 'category' && !form.category.trim()) {
      toast.error('Category is required for category discounts')
      return
    }
    if (form.type === 'bogo') {
      if (!parseNumber(form.buyQty) || !parseNumber(form.getQty)) {
        toast.error('BOGO needs buy/get quantities')
        return
      }
    }
    if (form.type === 'happy_hour') {
      if (!form.startTime || !form.endTime) {
        toast.error('Happy hour needs start and end times')
        return
      }
    }

    try {
      await createDiscount.mutateAsync({
        code: form.code.trim(),
        description: form.description.trim(),
        type: form.type,
        value,
        min_bill: parseNumber(form.minBill),
        max_discount: parseNumber(form.maxDiscount),
        usage_limit: parseNumber(form.usageLimit),
        usage_limit_per_day: parseNumber(form.usageLimitPerDay),
        usage_limit_per_customer: parseNumber(form.usageLimitPerCustomer),
        valid_from: toISOString(form.validFrom) || new Date().toISOString(),
        valid_until: toISOString(form.validUntil),
        category: form.type === 'category' ? form.category.trim() : null,
        buy_qty: form.type === 'bogo' ? parseNumber(form.buyQty) : null,
        get_qty: form.type === 'bogo' ? parseNumber(form.getQty) : null,
        start_time: form.type === 'happy_hour' ? form.startTime : null,
        end_time: form.type === 'happy_hour' ? form.endTime : null,
        active: form.active,
      })
      toast.success('Discount created')
      resetForm()
    } catch (error: any) {
      toast.error(error?.message || 'Failed to create discount')
    }
  }

  const handleToggleActive = async (id: string, active: boolean) => {
    try {
      await updateDiscount.mutateAsync({ id, updates: { active } })
      toast.success('Discount updated')
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update discount')
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteDiscount.mutateAsync(id)
      toast.success('Discount deleted')
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete discount')
    }
  }

  const grouped = useMemo(() => discounts || [], [discounts])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">Discounts & Coupons</h1>
        <p className="text-muted-foreground">Create promotions and manage usage rules.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Discount</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <Input
              placeholder="Code (e.g., SAVE10)"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            />
            <Input
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <Select
              value={form.type}
              onValueChange={(value) => setForm({ ...form, type: value as DiscountType })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                {typeOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder={form.type === 'percentage' ? 'Value (%)' : 'Value (₹)'}
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              disabled={form.type === 'bogo'}
            />
            <Input
              placeholder="Min Bill (₹)"
              value={form.minBill}
              onChange={(e) => setForm({ ...form, minBill: e.target.value })}
            />
            <Input
              placeholder="Max Discount (₹)"
              value={form.maxDiscount}
              onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
            />
            <Input
              placeholder="Usage Limit (total)"
              value={form.usageLimit}
              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
            />
            <Input
              placeholder="Usage Limit / Day"
              value={form.usageLimitPerDay}
              onChange={(e) => setForm({ ...form, usageLimitPerDay: e.target.value })}
            />
            <Input
              placeholder="Usage Limit / Customer"
              value={form.usageLimitPerCustomer}
              onChange={(e) => setForm({ ...form, usageLimitPerCustomer: e.target.value })}
            />
            <Input
              type="datetime-local"
              value={form.validFrom}
              onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
            />
            <Input
              type="datetime-local"
              value={form.validUntil}
              onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
            />
            {form.type === 'category' && (
              <Input
                placeholder="Category (e.g., Desserts)"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            )}
            {form.type === 'bogo' && (
              <>
                <Input
                  placeholder="Buy Qty"
                  value={form.buyQty}
                  onChange={(e) => setForm({ ...form, buyQty: e.target.value })}
                />
                <Input
                  placeholder="Get Qty"
                  value={form.getQty}
                  onChange={(e) => setForm({ ...form, getQty: e.target.value })}
                />
              </>
            )}
            {form.type === 'happy_hour' && (
              <>
                <Input
                  type="time"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                />
                <Input
                  type="time"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                />
              </>
            )}
            <div className="flex items-center gap-3">
              <Switch checked={form.active} onCheckedChange={(active) => setForm({ ...form, active })} />
              <span className="text-sm text-muted-foreground">Active</span>
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit" className="bg-gradient-warm hover:opacity-90">
                Create Discount
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Discounts</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground">Loading discounts...</p>
          ) : grouped.length === 0 ? (
            <p className="text-muted-foreground">No discounts yet.</p>
          ) : (
            <div className="space-y-3">
              {grouped.map((discount: any) => (
                <div key={discount.id} className="rounded-lg border border-border/60 bg-secondary/30 p-4">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{discount.code}</span>
                        <Badge variant="secondary" className="capitalize">
                          {discount.type?.replace('_', ' ')}
                        </Badge>
                        {discount.active ? (
                          <Badge className="bg-success/20 text-success">Active</Badge>
                        ) : (
                          <Badge variant="outline">Inactive</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{discount.description}</p>
                      <p className="text-xs text-muted-foreground">
                        Value: {discount.type === 'percentage' ? `${discount.value}%` : `₹${discount.value}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={!!discount.active}
                        onCheckedChange={(active) => handleToggleActive(discount.id, active)}
                      />
                      <Button variant="outline" onClick={() => handleDelete(discount.id)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-2 text-xs text-muted-foreground md:grid-cols-3">
                    <div>Min Bill: {discount.min_bill ? `₹${discount.min_bill}` : '-'}</div>
                    <div>Max Discount: {discount.max_discount ? `₹${discount.max_discount}` : '-'}</div>
                    <div>Usage Limit: {discount.usage_limit ?? '-'}</div>
                    <div>Per Day: {discount.usage_limit_per_day ?? '-'}</div>
                    <div>Per Customer: {discount.usage_limit_per_customer ?? '-'}</div>
                    <div>Category: {discount.category || '-'}</div>
                    <div>BOGO: {discount.buy_qty ? `Buy ${discount.buy_qty}` : '-'} {discount.get_qty ? `/ Get ${discount.get_qty}` : ''}</div>
                    <div>Happy Hour: {discount.start_time ? `${discount.start_time} - ${discount.end_time}` : '-'}</div>
                    <div>Valid: {discount.valid_from ? new Date(discount.valid_from).toLocaleString() : '-'} {discount.valid_until ? `to ${new Date(discount.valid_until).toLocaleString()}` : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
