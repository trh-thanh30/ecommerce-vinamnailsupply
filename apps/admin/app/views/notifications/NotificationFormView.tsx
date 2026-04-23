'use client';

import { useCreateAdminNotification } from '@/app/features/notifications/hooks/use-notifications';
import {
  notificationFormSchema,
  type NotificationFormInputValues,
  type NotificationFormValues,
} from '@/app/schema/notification.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Checkbox } from '@repo/ui/checkbox';
import { ChevronLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';

const roleOptions = ['ADMIN', 'STAFF', 'USER'] as const;

function parseUserIds(rawValue: string) {
  return rawValue
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function NotificationFormView() {
  const router = useRouter();
  const toast = useToast();
  const createNotification = useCreateAdminNotification();

  const form = useForm<NotificationFormInputValues, unknown, NotificationFormValues>({
    resolver: zodResolver(notificationFormSchema),
    defaultValues: {
      title: '',
      content: '',
      type: 'ADMIN_BROADCAST',
      scope: 'ALL',
      target_roles: [],
      target_user_ids: '',
      scheduled_at: '',
      metadata: '',
    },
  });

  const watchScope = form.watch('scope');

  const onSubmit = (values: NotificationFormValues) => {
    const metadata = values.metadata?.trim()
      ? (JSON.parse(values.metadata) as Record<string, unknown>)
      : undefined;

    createNotification.mutate(
      {
        title: values.title.trim(),
        content: values.content.trim(),
        type: values.type.trim(),
        scope: values.scope,
        target_roles: values.scope === 'ROLE' ? values.target_roles : undefined,
        target_user_ids: values.scope === 'USER' ? parseUserIds(values.target_user_ids) : undefined,
        scheduled_at: values.scheduled_at ? new Date(values.scheduled_at).toISOString() : undefined,
        metadata,
      },
      {
        onSuccess: () => {
          toast.success('Notification created successfully');
          router.push('/notifications');
        },
        onError: (error) => {
          toast.error(error.message || 'Failed to create notification');
        },
      },
    );
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="mx-auto max-w-4xl space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link href="/notifications">
            <Button variant="outline" size="icon" className="h-8 w-8" type="button">
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Create Notification</h1>
            <p className="text-sm text-muted-foreground">
              Compose a message for all users, selected roles, or a custom user list.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" type="button" onClick={() => router.push('/notifications')}>
            Cancel
          </Button>
          <Button type="submit" disabled={createNotification.isPending}>
            {createNotification.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Save Notification
          </Button>
        </div>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Message</CardTitle>
            <CardDescription>Define the primary content that recipients will see.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" placeholder="New order alert" {...form.register('title')} />
                {form.formState.errors.title ? (
                  <p className="text-xs text-red-500">{form.formState.errors.title.message}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Input id="type" placeholder="ADMIN_ORDER_CREATED" {...form.register('type')} />
                {form.formState.errors.type ? (
                  <p className="text-xs text-red-500">{form.formState.errors.type.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <textarea
                id="content"
                rows={6}
                placeholder="Write the notification content..."
                className="flex min-h-32 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                {...form.register('content')}
              />
              {form.formState.errors.content ? (
                <p className="text-xs text-red-500">{form.formState.errors.content.message}</p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Audience</CardTitle>
            <CardDescription>
              Choose whether to send to everyone, by role, or selected user IDs.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Scope</Label>
                <Controller
                  name="scope"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (value !== 'ROLE') {
                          form.setValue('target_roles', []);
                        }
                        if (value !== 'USER') {
                          form.setValue('target_user_ids', '');
                        }
                      }}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select audience" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All Users</SelectItem>
                        <SelectItem value="ROLE">By Role</SelectItem>
                        <SelectItem value="USER">Specific Users</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="scheduled_at">Schedule</Label>
                <Input id="scheduled_at" type="datetime-local" {...form.register('scheduled_at')} />
                <p className="text-[11px] text-muted-foreground">
                  Leave empty to send immediately.
                </p>
              </div>
            </div>

            {watchScope === 'ROLE' ? (
              <div className="space-y-3">
                <Label>Target Roles</Label>
                <div className="grid gap-3 rounded-xl border p-4 sm:grid-cols-3">
                  {roleOptions.map((role) => (
                    <Controller
                      key={role}
                      name="target_roles"
                      control={form.control}
                      render={({ field }) => {
                        const selectedRoles = field.value ?? [];
                        const checked = selectedRoles.includes(role);

                        return (
                          <label className="flex items-center gap-3 text-sm font-medium">
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(nextChecked) => {
                                const nextRoles = nextChecked
                                  ? [...selectedRoles, role]
                                  : selectedRoles.filter((item) => item !== role);
                                field.onChange(nextRoles);
                              }}
                            />
                            {role}
                          </label>
                        );
                      }}
                    />
                  ))}
                </div>
                {form.formState.errors.target_roles ? (
                  <p className="text-xs text-red-500">
                    {form.formState.errors.target_roles.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            {watchScope === 'USER' ? (
              <div className="space-y-2">
                <Label htmlFor="target_user_ids">Target User IDs</Label>
                <textarea
                  id="target_user_ids"
                  rows={4}
                  placeholder="uuid-1, uuid-2, uuid-3"
                  className="flex min-h-24 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  {...form.register('target_user_ids')}
                />
                <p className="text-[11px] text-muted-foreground">
                  Enter UUIDs separated by commas.
                </p>
                {form.formState.errors.target_user_ids ? (
                  <p className="text-xs text-red-500">
                    {form.formState.errors.target_user_ids.message}
                  </p>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Metadata</CardTitle>
            <CardDescription>
              Optional JSON object attached to the notification for client handling.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="metadata">Metadata JSON</Label>
            <textarea
              id="metadata"
              rows={6}
              placeholder='{"order_id":"...","priority":"high"}'
              className="flex min-h-32 w-full rounded-md border bg-transparent px-3 py-2 font-mono text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              {...form.register('metadata')}
            />
            {form.formState.errors.metadata ? (
              <p className="text-xs text-red-500">{form.formState.errors.metadata.message}</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
