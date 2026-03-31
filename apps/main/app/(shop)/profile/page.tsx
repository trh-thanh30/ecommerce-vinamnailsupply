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
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header section remains the same */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="relative group">
            <Avatar className="h-24 w-24 md:h-32 md:w-32 border-4 border-white shadow-xl">
              <AvatarImage src={user?.avatar_url} />
              <AvatarFallback className="text-2xl font-semibold bg-pink-50 text-pink-600">
                {user?.full_name?.[0] || user?.username?.[0]}
              </AvatarFallback>
            </Avatar>
            <button className="absolute bottom-1 right-1 p-2 bg-pink-600 text-white rounded-full shadow-lg hover:bg-pink-700 transition-all active:scale-90">
              <Camera size={18} />
            </button>
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold text-zinc-900 tracking-tight">
              {user?.full_name || user?.username}
            </h1>
            <p className="text-zinc-500 font-medium">Customer since March 2026</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Info Card remains the same */}
        <div className="bg-white border border-zinc-100 rounded-3xl p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-zinc-900 flex items-center gap-2">
              <User size={20} className="text-pink-600" />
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
                className="text-xs font-semibold text-primary-400 hover:underline"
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
                  className="bg-zinc-50 border-zinc-100 rounded-xl"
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
                <Input {...register('email')} className="bg-zinc-50 border-zinc-100 rounded-xl" />
                {errors.email && (
                  <p className="text-[10px] text-red-500 font-semibold">{errors.email.message}</p>
                )}
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={handleSubmit(onSave)}
                  className="flex-1 py-3 bg-pink-600 text-white text-xs font-semibold rounded-xl hover:bg-pink-700 transition-all"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-3 bg-white border border-zinc-200 text-zinc-600 text-xs font-semibold rounded-xl"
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
            <h3 className="text-lg font-semibold text-zinc-900 flex items-center gap-2">
              <MapPin size={20} className="text-pink-400" />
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
