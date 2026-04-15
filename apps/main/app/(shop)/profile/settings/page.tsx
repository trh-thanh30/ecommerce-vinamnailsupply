'use client';
import React from 'react';
import { Bell, Shield, Settings } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {/* Header section - matched boutique style */}
      <div className="space-y-10 pb-10 border-b border-zinc-100 w-full">
        <div className="space-y-2 w-full">
          <div className="flex items-center gap-3">
            <Settings size={32} className="text-primary-400 shrink-0" />
            <h1 className="text-2xl font-semibold text-primary-400 tracking-tight">
              Account Settings
            </h1>
          </div>
          <p className="text-sm text-zinc-500 font-medium">
            Manage your security and notification preferences
          </p>
        </div>
      </div>

      <div className="space-y-8">
        {/* Security Section */}
        <section className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-zinc-50">
            <h3 className="font-semibold text-primary-400 flex items-center gap-2">
              <Shield size={20} className="text-primary-400" />
              Security & Authentication
            </h3>
          </div>
          <div className="divide-y divide-zinc-50">
            <div className="p-6 flex items-center justify-between group hover:bg-zinc-50 transition-colors">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900">Change Password</p>
                <p className="text-xs text-zinc-400">
                  Update your account password regularly for security
                </p>
              </div>
              <button className="px-4 py-2 text-xs font-semibold text-zinc-900 border border-zinc-200 rounded-xl hover:bg-white hover:border-zinc-400 transition-all cursor-pointer">
                Update
              </button>
            </div>

            <div className="p-6 flex items-center justify-between group hover:bg-zinc-50 transition-colors">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900">Two-Factor Authentication</p>
                <p className="text-xs text-zinc-400">
                  Add an extra layer of security to your account
                </p>
              </div>
              <div className="w-10 h-5 bg-zinc-200 rounded-full relative cursor-pointer">
                <div className="absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-all" />
              </div>
            </div>
          </div>
        </section>

        {/* Notifications Section */}
        <section className="bg-white border border-zinc-100 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-zinc-50">
            <h3 className="font-semibold text-primary-400 flex items-center gap-2">
              <Bell size={20} className="text-primary-400" />
              Notifications
            </h3>
          </div>
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900">Order Updates</p>
                <p className="text-xs text-zinc-400">
                  Receive emails about your order status and shipping
                </p>
              </div>
              <div className="w-10 h-5 bg-primary-400 rounded-full relative cursor-pointer">
                <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full transition-all" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-zinc-900">Promotions & News</p>
                <p className="text-xs text-zinc-400">
                  Stay updated with our latest offers and boutique news
                </p>
              </div>
              <div className="w-10 h-5 bg-zinc-200 rounded-full relative cursor-pointer">
                <div className="absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-all" />
              </div>
            </div>
          </div>
        </section>

        {/* Danger Zone */}
        <div className="pt-4 px-6">
          <button className="text-xs font-semibold text-red-400 hover:text-red-600 transition-colors uppercase tracking-widest cursor-pointer">
            Deactivate Account
          </button>
        </div>
      </div>
    </div>
  );
}
