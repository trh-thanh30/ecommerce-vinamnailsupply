'use client';

import type { AdminUser } from '@/app/features/auth/api/auth.api';

interface AccountSummaryProps {
  user?: AdminUser;
}

export function AccountSummary({ user }: AccountSummaryProps) {
  const displayName = user?.full_name || user?.username || 'Admin User';

  return (
    <div className="min-w-0 space-y-1">
      <p className="break-words text-base font-semibold">
        <span className="font-normal text-muted-foreground">Name:</span> {displayName}
      </p>
      <p className="break-all text-sm text-muted-foreground">Email: {user?.email || 'No email'}</p>
      <p className="text-sm text-muted-foreground">Role: {user?.role || 'ADMIN'}</p>
    </div>
  );
}
