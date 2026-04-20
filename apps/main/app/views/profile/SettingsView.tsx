'use client';

import { Bell, Settings, Shield } from 'lucide-react';

export function SettingsView() {
  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="w-full space-y-10 border-b border-zinc-100 pb-10">
        <div className="w-full space-y-2">
          <div className="flex items-center gap-3">
            <Settings size={32} className="shrink-0 text-primary-400" />
            <h1 className="text-2xl font-semibold tracking-tight text-primary-400">
              Account Settings
            </h1>
          </div>
          <p className="text-sm font-medium text-zinc-500">
            Manage your security and notification preferences
          </p>
        </div>
      </div>

      <div className="space-y-8">
        <section className="overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-sm">
          <div className="border-b border-zinc-50 p-6">
            <h3 className="flex items-center gap-2 font-semibold text-primary-400">
              <Shield size={20} className="text-primary-400" />
              Security & Authentication
            </h3>
          </div>
          <div className="divide-y divide-zinc-50">
            <div className="group flex items-center justify-between p-6 transition-colors hover:bg-zinc-50">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900">Change Password</p>
                <p className="text-xs text-zinc-400">
                  Update your account password regularly for security
                </p>
              </div>
              <button className="cursor-pointer rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-900 transition-all hover:border-zinc-400 hover:bg-white">
                Update
              </button>
            </div>

            <div className="group flex items-center justify-between p-6 transition-colors hover:bg-zinc-50">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900">Two-Factor Authentication</p>
                <p className="text-xs text-zinc-400">
                  Add an extra layer of security to your account
                </p>
              </div>
              <div className="relative h-5 w-10 cursor-pointer rounded-full bg-zinc-200">
                <div className="absolute top-1 left-1 h-3 w-3 rounded-full bg-white transition-all" />
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-zinc-100 bg-white shadow-sm">
          <div className="border-b border-zinc-50 p-6">
            <h3 className="flex items-center gap-2 font-semibold text-primary-400">
              <Bell size={20} className="text-primary-400" />
              Notifications
            </h3>
          </div>
          <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900">Order Updates</p>
                <p className="text-xs text-zinc-400">
                  Receive emails about your order status and shipping
                </p>
              </div>
              <div className="relative h-5 w-10 cursor-pointer rounded-full bg-primary-400">
                <div className="absolute top-1 right-1 h-3 w-3 rounded-full bg-white transition-all" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900">Promotions & News</p>
                <p className="text-xs text-zinc-400">
                  Stay updated with our latest offers and boutique news
                </p>
              </div>
              <div className="relative h-5 w-10 cursor-pointer rounded-full bg-zinc-200">
                <div className="absolute top-1 left-1 h-3 w-3 rounded-full bg-white transition-all" />
              </div>
            </div>
          </div>
        </section>

        <div className="px-6 pt-4">
          <button className="cursor-pointer text-xs font-semibold tracking-widest text-red-400 uppercase transition-colors hover:text-red-600">
            Deactivate Account
          </button>
        </div>
      </div>
    </div>
  );
}
