'use client';

import type { AdminUser } from '@/app/features/auth/api/auth.api';

interface AccountSummaryProps {
  user?: AdminUser;
}

export function AccountSummary({ user }: AccountSummaryProps) {
  const displayName = user?.full_name || user?.username || 'Admin User';

  return (
    <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 text-left text-sm">
      <dt className="text-muted-foreground">Name:</dt>
      <dd className="break-words font-semibold">{displayName}</dd>
      <dt className="text-muted-foreground">Email:</dt>
      <dd className="break-all text-muted-foreground">{user?.email || 'No email'}</dd>
      <dt className="text-muted-foreground">Role:</dt>
      <dd className="text-muted-foreground">{user?.role || 'ADMIN'}</dd>
    </dl>
  );
}
