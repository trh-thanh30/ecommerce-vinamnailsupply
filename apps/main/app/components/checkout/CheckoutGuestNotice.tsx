'use client';

import { UserRound } from 'lucide-react';

interface CheckoutGuestNoticeProps {
  onSignIn: () => void;
}

export default function CheckoutGuestNotice({ onSignIn }: CheckoutGuestNoticeProps) {
  return (
    <aside
      aria-labelledby="checkout-guest-notice-title"
      className="overflow-hidden rounded-md border border-primary-100 bg-white shadow-sm shadow-primary-50"
    >
      <div className="bg-primary-50/40 px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <UserRound aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary-500" />
          <div className="min-w-0">
            <h2
              id="checkout-guest-notice-title"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-primary-500"
            >
              Checkout as guest
            </h2>
            <p className="mt-2 text-sm leading-5 text-zinc-500">
              You can place this order without signing in. Use your email address to receive invoice
              and order updates.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-primary-100 bg-white px-5 py-3.5 sm:pl-13">
        <p className="text-sm text-gray-500">
          Already have an account?{' '}
          <button
            type="button"
            onClick={onSignIn}
            className="cursor-pointer font-medium text-primary-500 underline decoration-primary-300 underline-offset-4 transition-colors hover:text-primary-600"
          >
            Sign in
          </button>
        </p>
      </div>
    </aside>
  );
}
