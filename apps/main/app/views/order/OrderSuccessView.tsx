'use client';

import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Home, Package } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { notificationKeys } from '../../api/notification.api';

export default function OrderSuccessView() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [orderCode, setOrderCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);
  const orderStatusHref =
    orderCode && orderCode !== 'SUCCESSFUL'
      ? `/profile/orders/${encodeURIComponent(orderCode)}`
      : '/profile/orders';

  useEffect(() => {
    // Check for Stripe success or local session success
    const stripeSuccess = searchParams.get('redirect_status') === 'succeeded';
    const sessionSuccess =
      typeof window !== 'undefined' && sessionStorage.getItem('order_success') === 'true';

    // Retrieve order code from URL or session
    const urlOrderCode = searchParams.get('order_code');
    const sessionOrderCode =
      typeof window !== 'undefined' ? sessionStorage.getItem('order_code') : null;

    if (stripeSuccess || sessionSuccess) {
      setIsAuthorized(true);
      setOrderCode(urlOrderCode || sessionOrderCode || 'SUCCESSFUL');
      // Invalidate notifications only once on success
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    } else {
      // If none of the success flags are present, redirect to home
      // We use a tiny delay to allow hydration to settle in case of race conditions
      const timeout = setTimeout(() => {
        router.replace('/');
      }, 500);
      return () => clearTimeout(timeout);
    }
  }, [searchParams, router, queryClient]);

  // Handle auto-redirect timer
  useEffect(() => {
    if (isAuthorized) {
      const timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [isAuthorized]);

  // Handle redirect when countdown hits 0
  useEffect(() => {
    if (isAuthorized && countdown === 0) {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('order_success');
        sessionStorage.removeItem('order_code');
      }
      router.push('/');
    }
  }, [isAuthorized, countdown, router]);

  // Manual cleanup moved to here to avoid clearing during hydration/re-renders
  const handleManualNavigate = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('order_success');
      sessionStorage.removeItem('order_code');
    }
  };

  if (isAuthorized === null) {
    // Show a clean loading state or blank screen while authorizing
    return <div className="min-h-screen bg-white" />;
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center space-y-8">
        {/* Success Icon Animation */}
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', duration: 0.8, bounce: 0.4 }}
          className="flex justify-center"
        >
          <div className="p-4 bg-primary-50 rounded-full">
            <CheckCircle2 size={64} className="text-primary-500" />
          </div>
        </motion.div>

        <div className="space-y-3">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-semibold text-primary-400 uppercase tracking-tight"
          >
            Order Received
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-zinc-500 text-sm font-medium uppercase tracking-widest leading-relaxed"
          >
            Thank you for your purchase. We&apos;ve sent a confirmation email to your inbox.
          </motion.p>
        </div>

        {/* Order Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white border border-zinc-100 p-8 shadow-2xl shadow-zinc-200/50 space-y-6"
        >
          <div className="flex items-center justify-center gap-4 text-xs font-semibold uppercase tracking-widest text-primary-400">
            <Package size={16} />
            ORDER #{orderCode}
          </div>

          <div className="h-px bg-zinc-100 w-full" />

          <div className="space-y-4">
            <Link
              href={orderStatusHref}
              onClick={handleManualNavigate}
              className="group flex items-center justify-between p-4 border border-zinc-100 hover:border-zinc-100 transition-all duration-300"
            >
              <span className="text-xs font-semibold uppercase tracking-widest text-zinc-600">
                View Order Status
              </span>
              <ArrowRight
                size={16}
                className="text-zinc-300 group-hover:text-zinc-900 transition-colors"
              />
            </Link>

            <Link
              href="/"
              onClick={handleManualNavigate}
              className="flex items-center justify-center gap-3 w-full bg-primary-400 text-white py-4 font-semibold text-xs uppercase tracking-[0.2em] hover:bg-primary-500 transition-all duration-500"
            >
              <Home size={16} />
              Continue Shopping
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="space-y-4"
        >
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-[0.3em]">
            Need help? Contact our support team
          </p>
          <p className="text-[10px] text-zinc-400 uppercase tracking-widest">
            Redirecting to home in {countdown} seconds...
          </p>
        </motion.div>
      </div>
    </div>
  );
}
