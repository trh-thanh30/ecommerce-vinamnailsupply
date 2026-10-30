'use client';

import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { cn } from '@repo/ui/lib/utils';
import { RefreshCw } from 'lucide-react';
import { useRef, useState } from 'react';

interface ResetRefreshButtonProps {
  onReset: () => void;
  onRefresh: () => Promise<unknown>;
  isFetching?: boolean;
}

export function ResetRefreshButton({
  onReset,
  onRefresh,
  isFetching = false,
}: ResetRefreshButtonProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const pending = useRef(false);
  const toast = useToast();
  const busy = isRefreshing || isFetching;

  const handleClick = async () => {
    if (pending.current || isFetching) return;
    pending.current = true;
    setIsRefreshing(true);
    try {
      onReset();
      await onRefresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to refresh data');
    } finally {
      pending.current = false;
      setIsRefreshing(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-9 w-full gap-2 sm:w-auto"
      title="Reset filters and refresh data."
      disabled={busy}
      aria-busy={busy}
      onClick={handleClick}
    >
      <RefreshCw aria-hidden="true" className={cn('h-4 w-4', busy && 'animate-spin')} />
      {busy ? 'Refreshing...' : 'Reset & Refresh'}
    </Button>
  );
}
