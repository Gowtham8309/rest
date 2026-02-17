import { useMemo, useState } from 'react'
import { ShieldCheck, UserCog } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useProfiles, useUpdateProfile } from '@/hooks/useSupabase'
import { toast } from 'sonner'

const roleOptions = ['waiter', 'cashier', 'manager', 'admin'] as const

const roleCapabilities = [
  {
    role: 'waiter',
    items: [
      'Take orders and add items',
      'View kitchen status',
      'View own tables and orders',
      'Cancel orders before sending to kitchen',
    ],
  },
  {
    role: 'cashier',
    items: [
      'Create invoices and mark paid',
      'View unpaid bills',
      'View invoice history',
    ],
  },
  {
    role: 'manager',
    items: [
      'Manage tables and reservations',
      'Inventory overview and alerts',
      'Sales reports and item sales',
    ],
  },
  {
    role: 'admin',
    items: [
      'Manage menu',
      'Manage staff roles',
      'Manage discounts',
    ],
  },
]

export default function RolesPermissions() {
  const { data: profiles, isLoading } = useProfiles()
  const updateProfile = useUpdateProfile()
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return profiles || []
    return (profiles || []).filter((p: any) => {
      const name = (p.full_name || '').toLowerCase()
      const email = (p.email || '').toLowerCase()
      return name.includes(q) || email.includes(q)
    })
  }, [profiles, query])

  const handleRoleChange = async (id: string, role: string) => {
    try {
      await updateProfile.mutateAsync({ id, updates: { role } })
      toast.success('Role updated')
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update role')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Roles & Permissions</h1>
          <p className="text-muted-foreground">Manage staff access and roles.</p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-primary" />
            Staff Accounts
          </CardTitle>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or email"
            className="max-w-xs"
          />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground">Loading staff...</p>
          ) : filtered.length === 0 ? (
            <p className="text-muted-foreground">No staff found.</p>
          ) : (
            <div className="space-y-3">
              {filtered.map((profile: any) => (
                <div
                  key={profile.id}
                  className="flex flex-col gap-3 rounded-lg border border-border/60 bg-secondary/30 p-4 md:flex-row md:items-center md:justify-between"
                >
                  <div>
                    <p className="font-medium">
                      {profile.full_name || 'Unnamed User'}
                    </p>
                    <p className="text-sm text-muted-foreground">{profile.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="capitalize">
                      {profile.role}
                    </Badge>
                    <Select
                      value={profile.role}
                      onValueChange={(value) => handleRoleChange(profile.id, value)}
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {roleOptions.map((role) => (
                          <SelectItem key={role} value={role} className="capitalize">
                            {role}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Role Capabilities
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {roleCapabilities.map((capability) => (
            <div key={capability.role} className="rounded-lg border border-border/60 bg-secondary/30 p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold capitalize">{capability.role}</h3>
                <Badge variant="secondary" className="capitalize">
                  {capability.role}
                </Badge>
              </div>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {capability.items.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
