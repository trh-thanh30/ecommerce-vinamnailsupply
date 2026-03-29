'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { LoginView } from '@/app/views/auth/LoginView';
import { RegisterView } from '@/app/views/auth/RegisterView';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@repo/ui/dialog';
import { useState } from 'react';

export function AuthDialog() {
  const showAuthModal = useAuthStore((state) => state.showAuthModal);
  const setShowAuthModal = useAuthStore((state) => state.setShowAuthModal);
  const [mode, setMode] = useState<'login' | 'register'>('login');

  return (
    <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
      <DialogContent className="sm:max-w-160 p-0 border-none bg-transparent">
        <DialogTitle className="sr-only">Authentication</DialogTitle>
        <DialogDescription className="sr-only">
          Log in or create an account to continue with your purchase.
        </DialogDescription>
        <div className="bg-transparent animate-in fade-in zoom-in-[0.98] slide-in-from-bottom-4 duration-500 ease-out">
          {mode === 'login' ? (
            <LoginView onSwitchToRegister={() => setMode('register')} isModal />
          ) : (
            <RegisterView onSwitchToLogin={() => setMode('login')} isModal />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
