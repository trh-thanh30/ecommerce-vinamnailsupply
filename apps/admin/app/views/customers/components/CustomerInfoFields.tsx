'use client';

import type {
  CustomerCreateFormValues,
  CustomerUpdateFormValues,
} from '@/app/schema/customer.schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import type { ReactNode } from 'react';
import { Controller, type UseFormReturn } from 'react-hook-form';

interface BaseCustomerInfoFieldsProps {
  footer?: ReactNode;
}

export function CreateCustomerInfoFields({
  form,
  footer,
}: BaseCustomerInfoFieldsProps & {
  form: UseFormReturn<CustomerCreateFormValues>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Information</CardTitle>
        <CardDescription>Update the customer profile and account details.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name *</Label>
            <Input id="full_name" placeholder="e.g. John Doe" {...form.register('full_name')} />
            {form.formState.errors.full_name && (
              <p className="text-xs text-red-500">
                {String(form.formState.errors.full_name.message)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="e.g. john@example.com"
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-red-500">{String(form.formState.errors.email.message)}</p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username *</Label>
            <Input id="username" placeholder="e.g. johndoe" {...form.register('username')} />
            {form.formState.errors.username && (
              <p className="text-xs text-red-500">
                {String(form.formState.errors.username.message)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input id="phone" placeholder="e.g. 0123456789" {...form.register('phone')} />
            {form.formState.errors.phone && (
              <p className="text-xs text-red-500">{String(form.formState.errors.phone.message)}</p>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="avatar_url">Avatar URL</Label>
          <Input
            id="avatar_url"
            placeholder="https://example.com/avatar.jpg"
            {...form.register('avatar_url')}
          />
          {form.formState.errors.avatar_url && (
            <p className="text-xs text-red-500">
              {String(form.formState.errors.avatar_url.message)}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="customer_tier">Customer Tier</Label>
          <Controller
            name="customer_tier"
            control={form.control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger id="customer_tier">
                  <SelectValue placeholder="Select customer tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEMBER">Member</SelectItem>
                  <SelectItem value="WHOLESALE">Wholesale</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </CardContent>
      {footer ? <CardContent className="pt-0 flex justify-end">{footer}</CardContent> : null}
    </Card>
  );
}

export function EditCustomerInfoFields({
  form,
  footer,
}: BaseCustomerInfoFieldsProps & {
  form: UseFormReturn<CustomerUpdateFormValues>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Information</CardTitle>
        <CardDescription>Update the customer profile and account details.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name *</Label>
            <Input id="full_name" placeholder="e.g. John Doe" {...form.register('full_name')} />
            {form.formState.errors.full_name && (
              <p className="text-xs text-red-500">
                {String(form.formState.errors.full_name.message)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="e.g. john@example.com"
              {...form.register('email')}
            />
            {form.formState.errors.email && (
              <p className="text-xs text-red-500">{String(form.formState.errors.email.message)}</p>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="username">Username *</Label>
            <Input id="username" placeholder="e.g. johndoe" {...form.register('username')} />
            {form.formState.errors.username && (
              <p className="text-xs text-red-500">
                {String(form.formState.errors.username.message)}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number *</Label>
            <Input id="phone" placeholder="e.g. 0123456789" {...form.register('phone')} />
            {form.formState.errors.phone && (
              <p className="text-xs text-red-500">{String(form.formState.errors.phone.message)}</p>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="avatar_url">Avatar URL</Label>
          <Input
            id="avatar_url"
            placeholder="https://example.com/avatar.jpg"
            {...form.register('avatar_url')}
          />
          {form.formState.errors.avatar_url && (
            <p className="text-xs text-red-500">
              {String(form.formState.errors.avatar_url.message)}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="customer_tier">Customer Tier</Label>
          <Controller
            name="customer_tier"
            control={form.control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger id="customer_tier">
                  <SelectValue placeholder="Select customer tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEMBER">Member</SelectItem>
                  <SelectItem value="WHOLESALE">Wholesale</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </CardContent>
      {footer ? <CardContent className="pt-0 flex justify-end">{footer}</CardContent> : null}
    </Card>
  );
}
