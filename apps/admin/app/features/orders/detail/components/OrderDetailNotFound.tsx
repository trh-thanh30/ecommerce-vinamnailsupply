import { Button } from '@repo/ui/button';
import { AlertCircle } from 'lucide-react';
import Link from 'next/link';

export function OrderDetailNotFound() {
  return (
    <div className="flex flex-col items-center justify-center space-y-4 py-24 text-muted-foreground">
      <AlertCircle className="h-12 w-12 text-destructive/50" />
      <p className="text-lg font-medium">Order not found.</p>
      <Link href="/orders">
        <Button variant="outline">Back to Orders</Button>
      </Link>
    </div>
  );
}
