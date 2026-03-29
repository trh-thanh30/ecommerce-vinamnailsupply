'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Package, ArrowRight, Home } from 'lucide-react';
import { motion } from 'framer-motion';

export default function OrderSuccessPage() {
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
            ORDER #SUCCESSFUL
          </div>

          <div className="h-px bg-zinc-100 w-full" />

          <div className="space-y-4">
            <Link
              href="/profile/orders"
              className="group flex items-center justify-between p-4 border border-zinc-100 hover:border-zinc-900 transition-all duration-300"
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
              className="flex items-center justify-center gap-3 w-full bg-primary-400 text-white py-4 font-semibold text-xs uppercase tracking-[0.2em] hover:bg-primary-500 transition-all duration-500"
            >
              <Home size={16} />
              Continue Shopping
            </Link>
          </div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-xs font-semibold text-gray-500 uppercase tracking-[0.3em]"
        >
          Need help? Contact our support team
        </motion.p>
      </div>
    </div>
  );
}
