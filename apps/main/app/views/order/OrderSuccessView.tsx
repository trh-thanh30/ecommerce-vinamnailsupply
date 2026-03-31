'use client';

import { CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import CheckoutSteps from '@/app/(shop)/checkout/components/CheckoutSteps';
import ContinueShoppingButton from '@/app/(shop)/cart/components/ContinueShoppingButton';
import { useCart } from '@/app/hooks/useCart';
import { useQueryClient } from '@tanstack/react-query';

export default function OrderSuccessView() {
  const [mounted, setMounted] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const { clearSelection } = useCart();
  const queryClient = useQueryClient();

  useEffect(() => {
    setMounted(true);
    // Generate a random order number
    setOrderNumber(Math.random().toString(36).toUpperCase().substring(2, 10));

    // Clear cart and selection on success page mount (handles redirects)
    queryClient.invalidateQueries({ queryKey: ['cart'] });
    clearSelection();
  }, [queryClient, clearSelection]);

  if (!mounted) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-12">
        <CheckoutSteps currentStep={3} />
      </div>

      <div className="max-w-3xl mx-auto text-center py-16 px-8 bg-white rounded-[3rem] border-2 border-primary-50 shadow-sm relative overflow-hidden">
        {/* Decorative background element */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary-50 rounded-full blur-3xl opacity-50" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-blue-50 rounded-full blur-3xl opacity-50" />

        <div className="relative z-10">
          <div className="flex justify-center mb-8">
            <div className="relative">
              <div className="absolute inset-0 bg-green-100 rounded-full scale-150 blur-xl opacity-50 animate-pulse" />
              <div className="bg-green-500 text-white p-6 rounded-full shadow-lg relative">
                <CheckCircle2 size={64} strokeWidth={2.5} />
              </div>
            </div>
          </div>

          <h1 className="text-4xl md:text-5xl font-black text-zinc-900 mb-4 uppercase italic tracking-tighter">
            Order Confirmed!
          </h1>

          <p className="text-gray-500 text-lg mb-8 max-w-md mx-auto font-medium">
            Thank you for your purchase. Your order{' '}
            <span className="text-zinc-900 font-bold">#{orderNumber}</span> has been placed
            successfully.
          </p>

          <div className="bg-gray-50 rounded-2xl p-6 mb-10 border border-gray-100 inline-block text-left w-full max-w-md">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 mb-4">
              What&apos;s next?
            </h3>
            <ul className="space-y-4">
              <li className="flex gap-3 items-start">
                <div className="bg-primary-100 text-primary-600 p-1 rounded-md mt-0.5">
                  <CheckCircle2 size={14} />
                </div>
                <p className="text-sm text-zinc-600">Confirmation email sent to your inbox.</p>
              </li>
              <li className="flex gap-3 items-start">
                <div className="bg-primary-100 text-primary-600 p-1 rounded-md mt-0.5">
                  <CheckCircle2 size={14} />
                </div>
                <p className="text-sm text-zinc-600">
                  Our team is preparing your beautiful package.
                </p>
              </li>
              <li className="flex gap-3 items-start">
                <div className="bg-pink-100 text-pink-600 p-1 rounded-md mt-0.5">
                  <CheckCircle2 size={14} />
                </div>
                <p className="text-sm text-zinc-600">
                  You&apos;ll receive a tracking number within 24 hours.
                </p>
              </li>
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <ContinueShoppingButton
              variant="solid"
              className="px-8 py-4 rounded-2xl text-[12px]! shadow-xl"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
