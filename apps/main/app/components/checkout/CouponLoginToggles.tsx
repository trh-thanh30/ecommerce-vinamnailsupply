'use client';

import React, { useState } from 'react';
import { User, Tag, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const CustomToggleCard = ({
  icon: Icon,
  title,
  linkText,
  children,
  isOpen,
  onToggle,
}: {
  icon: React.ElementType;
  title: string;
  linkText: string;
  children: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
}) => (
  <div className="animate-in fade-in slide-in-from-top-4 duration-700">
    {/* Toggle Header */}
    <div
      onClick={onToggle}
      className={cn(
        'flex items-center justify-between p-5 border cursor-pointer transition-all duration-300 group bg-white',
        isOpen ? 'border-zinc-900' : 'border-zinc-100 hover:border-color-primary-500',
      )}
    >
      <div className="flex items-center gap-4">
        <Icon
          size={18}
          className={cn(
            'transition-colors',
            isOpen ? 'text-gray-900' : 'text-zinc-400 group-hover:text-gray-900',
          )}
        />
        <div>
          <p
            className={cn(
              'text-[11px] font-bold uppercase tracking-widest transition-colors',
              isOpen ? 'text-zinc-900' : 'text-zinc-500 group-hover:text-gray-900',
            )}
          >
            {title} <span className="text-color-primary-400 ml-1">{linkText}</span>
          </p>
        </div>
      </div>
      <ChevronDown
        size={18}
        className={cn(
          'transition-all duration-300',
          isOpen ? 'rotate-180 text-gray-900' : 'text-zinc-300 group-hover:text-gray-900',
        )}
      />
    </div>

    {/* Expandable Content */}
    <div
      className={cn(
        'overflow-hidden transition-all duration-500 ease-in-out border-x border-b border-zinc-100 bg-white',
        isOpen
          ? 'max-h-[500px] opacity-100 p-6 visible'
          : 'max-h-0 opacity-0 p-0 invisible border-none',
      )}
    >
      {children}
    </div>
  </div>
);

export default function CouponLoginToggles() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isCouponOpen, setIsCouponOpen] = useState(false);

  return (
    <div className="space-y-2 mb-2">
      <CustomToggleCard
        icon={User}
        title="Returning customer?"
        linkText="Click here to login"
        isOpen={isLoginOpen}
        onToggle={() => setIsLoginOpen(!isLoginOpen)}
      >
        <p className="text-xs mb-6 font-bold text-zinc-400 uppercase tracking-widest leading-relaxed">
          If you have shopped with us before, please enter your details below. If you are a new
          customer, please proceed to the Billing section.
        </p>
        <div className="space-y-4 max-w-md">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
              Username or email <span className="text-color-primary-400">*</span>
            </label>
            <input
              className="w-full bg-white border border-zinc-200 p-3 rounded-none focus:outline-none focus:border-color-primary-500 focus:ring-1 focus:ring-color-primary-500/20 transition-all text-sm font-medium placeholder:text-zinc-300"
              placeholder="Username or email"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
              Password <span className="text-color-primary-400">*</span>
            </label>
            <input
              className="w-full bg-white border border-zinc-200 p-3 rounded-none focus:outline-none focus:border-color-primary-500 focus:ring-1 focus:ring-color-primary-500/20 transition-all text-sm font-medium placeholder:text-zinc-300"
              type="password"
              placeholder="Password"
            />
          </div>
          <button className="bg-zinc-900 text-white px-8 py-3 rounded-none font-bold uppercase text-xs tracking-widest hover:bg-color-primary-500 transition-all">
            Login
          </button>
        </div>
      </CustomToggleCard>

      <CustomToggleCard
        icon={Tag}
        title="Have a coupon?"
        linkText="Click here to enter your code"
        isOpen={isCouponOpen}
        onToggle={() => setIsCouponOpen(!isCouponOpen)}
      >
        <div className="flex gap-3 max-w-md">
          <div className="grow space-y-1.5">
            <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
              Coupon code
            </label>
            <input
              className="w-full bg-white border border-zinc-200 p-3 rounded-none focus:outline-none focus:border-color-primary-500 focus:ring-1 focus:ring-color-primary-500/20 transition-all text-sm font-medium placeholder:text-zinc-300"
              placeholder="Coupon code"
            />
          </div>
          <div className="flex items-end">
            <button className="bg-zinc-900 text-white px-8 py-3 rounded-none font-bold uppercase text-xs tracking-widest hover:bg-color-primary-500 transition-all h-[46px]">
              Apply
            </button>
          </div>
        </div>
      </CustomToggleCard>
    </div>
  );
}
