'use client';

import type {
  CustomerCreateFormValues,
  CustomerPasswordFormValues,
} from '@/app/schema/customer.schema';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { type UseFormReturn } from 'react-hook-form';

export function CreatePasswordFields({ form }: { form: UseFormReturn<CustomerCreateFormValues> }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="password">Password *</Label>
        <Input
          id="password"
          type="password"
          placeholder="••••••••"
          {...form.register('password')}
        />
        {form.formState.errors.password && (
          <p className="text-xs text-red-500">{String(form.formState.errors.password.message)}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirm Password *</Label>
        <Input
          id="confirmPassword"
          type="password"
          placeholder="••••••••"
          {...form.register('confirmPassword')}
        />
        {form.formState.errors.confirmPassword && (
          <p className="text-xs text-red-500">
            {String(form.formState.errors.confirmPassword.message)}
          </p>
        )}
      </div>
    </div>
  );
}

export function ChangePasswordFields({
  form,
}: {
  form: UseFormReturn<CustomerPasswordFormValues>;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="password">Password *</Label>
        <Input
          id="password"
          type="password"
          placeholder="••••••••"
          {...form.register('password')}
        />
        {form.formState.errors.password && (
          <p className="text-xs text-red-500">{String(form.formState.errors.password.message)}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirm Password *</Label>
        <Input
          id="confirmPassword"
          type="password"
          placeholder="••••••••"
          {...form.register('confirmPassword')}
        />
        {form.formState.errors.confirmPassword && (
          <p className="text-xs text-red-500">
            {String(form.formState.errors.confirmPassword.message)}
          </p>
        )}
      </div>
    </div>
  );
}
