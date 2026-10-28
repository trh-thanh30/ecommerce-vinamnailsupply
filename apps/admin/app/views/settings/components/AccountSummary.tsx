'use client';

import type { AdminUser } from '@/app/features/auth/api/auth.api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { ShieldCheck, UserCircle } from 'lucide-react';

interface AccountSummaryProps {
  user?: AdminUser;
}

export function AccountSummary({ user }: AccountSummaryProps) {
  const displayName = user?.full_name || user?.username || 'Admin User';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
        <CardDescription>Your current administrator profile details.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border bg-surface-subtle p-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted">
            {user?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar_url} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              <UserCircle className="h-7 w-7 text-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <p className="truncate text-sm text-muted-foreground">{user?.email || 'No email'}</p>
          </div>
        </div>

        <div className="rounded-xl border p-4">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <p className="text-sm font-medium">Role & Access</p>
          </div>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              Role:
              <span className="ml-2 font-medium text-foreground">{user?.role || 'ADMIN'}</span>
            </p>
            {user?.phone && (
              <p>
                Phone:
                <span className="ml-2 font-medium text-foreground">{user.phone}</span>
              </p>
            )}
            <p>Use a strong password and rotate it periodically for better security.</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
