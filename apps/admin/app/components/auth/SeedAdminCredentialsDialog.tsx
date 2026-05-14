'use client';

import { useAuth } from '@/app/features/auth/hooks/use-auth';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/dialog';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const DEFAULT_SEED_ADMIN_EMAIL = 'admin@example.com';
const SEED_ADMIN_DIALOG_SEEN_KEY = 'seed_admin_credentials_dialog_seen';

export function SeedAdminCredentialsDialog() {
  const { user } = useAuth();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (user?.email !== DEFAULT_SEED_ADMIN_EMAIL) return;
    if (sessionStorage.getItem(SEED_ADMIN_DIALOG_SEEN_KEY) === '1') return;

    sessionStorage.setItem(SEED_ADMIN_DIALOG_SEEN_KEY, '1');
    setIsOpen(true);
  }, [user?.email]);

  const goToProfileSettings = () => {
    setIsOpen(false);
    router.push('/settings/profile');
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Update admin credentials</DialogTitle>
          <DialogDescription>
            The admin account is still using the seeded email. Please update the email and password
            in profile settings.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Seed credentials are still active.</p>
            <p className="mt-1 text-amber-800">
              Change both the email and password before continuing regular admin work.
            </p>
          </div>
        </div>

        <Button type="button" className="w-full" onClick={goToProfileSettings}>
          Go to profile settings
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </DialogContent>
    </Dialog>
  );
}
