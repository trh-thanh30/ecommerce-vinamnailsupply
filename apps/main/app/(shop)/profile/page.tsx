'use client';
import React, { useState } from 'react';
import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { Camera, User, MapPin, Check, X } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@repo/ui/avatar';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';

const profileSchema = z.object({
  full_name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
});

type ProfileFormInput = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || '',
      email: user?.email || '',
    },
  });

  const onSave = async (data: ProfileFormInput) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setUser({ ...user!, full_name: data.full_name, email: data.email });
    setIsEditing(false);
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {/* Header section - Standalone title with improved spacing */}
      <div className="space-y-10 pb-10 border-b border-zinc-100 w-full">
        <div className="space-y-2 w-full">
          <div className="flex items-center gap-3">
            <User size={32} className="text-primary-400 shrink-0" />
            <h1 className="text-2xl font-semibold text-primary-400 tracking-tight">My Profile</h1>
          </div>
          <p className="text-sm text-zinc-500 font-medium">
            Manage your personal information and account security.
          </p>
        </div>

        <div className="flex items-center gap-10">
          <div className="relative group">
            <Avatar className="h-24 w-24 md:h-28 md:w-28 border-4 border-white shadow-xl">
              <AvatarImage src={user?.avatar_url} />
              <AvatarFallback className="text-2xl font-semibold bg-primary-50 text-primary-400">
                {user?.full_name?.[0] || user?.username?.[0]}
              </AvatarFallback>
            </Avatar>
            <button className="absolute -bottom-1 -right-1 p-2.5 bg-primary-400 text-white rounded-full shadow-lg hover:bg-primary-500 transition-all active:scale-90 focus:outline-none">
              <Camera size={16} />
            </button>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl md:text-3xl font-semibold text-zinc-900 tracking-tight">
              {user?.full_name || user?.username}
            </h2>
            <p className="text-zinc-500 font-medium">Customer since March 2026</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Info Card remains the same */}
        <div className="bg-white border border-zinc-100 rounded-3xl p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-primary-400 flex items-center gap-2">
              <User size={20} className="text-primary-400" />
              Personal Information
            </h3>
            {isEditing ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsEditing(false)}
                  className="p-2 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-full transition-all"
                >
                  <X size={18} />
                </button>
                <button
                  onClick={handleSubmit(onSave)}
                  className="p-2 text-green-600 hover:bg-green-50 rounded-full transition-all"
                >
                  <Check size={18} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsEditing(true)}
                className="text-xs font-semibold text-primary-400 hover:underline hover:cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          {isEditing ? (
            <form className="space-y-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest">
                  Full Name
                </Label>
                <Input
                  {...register('full_name')}
                  className="bg-zinc-50 border-zinc-100 rounded-xl focus:ring-primary-400/20"
                />
                {errors.full_name && (
                  <p className="text-[10px] text-red-500 font-semibold">
                    {errors.full_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest">
                  Email Address
                </Label>
                <Input
                  {...register('email')}
                  className="bg-zinc-50 border-zinc-100 rounded-xl focus:ring-primary-400/20"
                />
                {errors.email && (
                  <p className="text-[10px] text-red-500 font-semibold">{errors.email.message}</p>
                )}
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={handleSubmit(onSave)}
                  className="flex-1 py-3 bg-primary-400 text-white text-xs font-semibold rounded-xl hover:bg-primary-500 transition-all cursor-pointer"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-600 text-xs font-semibold rounded-xl hover:bg-zinc-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest">
                    Full Name
                  </span>
                  <p className="text-sm font-medium text-zinc-900">
                    {user?.full_name || user?.username}
                  </p>
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest">
                  Email Address
                </span>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-zinc-900">{user?.email}</p>
                  <span className="px-2 py-0.5 bg-green-50 text-green-600 text-[10px] font-semibold uppercase rounded">
                    Verified
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
        {/* Shipping Address Card */}
        <div className="bg-white border border-zinc-100 rounded-3xl p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-primary-400 flex items-center gap-2">
              <MapPin size={20} className="text-primary-400" />
              Default Address
            </h3>
          </div>

          <div className="bg-zinc-50 rounded-2xl p-6 border border-zinc-100/50 space-y-2">
            <p className="text-sm font-medium text-zinc-900">{user?.full_name || user?.username}</p>
            <p className="text-sm text-zinc-500 leading-relaxed">
              221B Baker Street
              <br />
              London, NW1 6XE
              <br />
              United Kingdom
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
