'use client';

import { useFormSave } from '@/app/hooks/use-form-save';

import { MobileFormActions } from '@/app/components/ui/mobile-form-actions';
import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';
import { useDiscardConfirmation } from '@/app/components/ui/discard-button';

import { useCreateAdminNotification } from '@/app/features/notifications/hooks/use-notifications';
import { useNotificationMetadataFields } from '@/app/features/notifications/hooks/use-notification-metadata-fields';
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
import { ChevronLeft, Loader2, Plus, X, RotateCcw, Save } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';

const RichTextEditor = dynamic(() => import('@repo/ui/editor').then((mod) => mod.RichTextEditor), {
  ssr: false,
  loading: () => <div className="h-32 w-full animate-pulse rounded-md bg-muted" />,
});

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
  const metadataFields = useNotificationMetadataFields();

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
  const headerActionsRef = useRef<HTMLDivElement>(null);
  const isDirty = form.formState.isDirty || metadataFields.isDirty;
  const handleDiscard = () => {
    form.reset();
    metadataFields.reset();
  };
  const { requestDiscard, confirmationDialog } = useDiscardConfirmation(isDirty, handleDiscard);
  const { requestBack } = useUnsavedChangesGuard({
    backHref: '/notifications',
    isDirty: isDirty,
    isSubmitting: createNotification.isPending,
  });

  const onSubmit = (values: NotificationFormValues) => {
    const metadata = metadataFields.getMetadata();

    if (metadata === null) {
      toast.error('Please complete metadata details before saving');
      return;
    }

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

  const handleSave = useFormSave(
    isDirty,
    createNotification.isPending,
    form.handleSubmit(onSubmit),
    'create',
  );

  return (
    <form
      onSubmit={handleSave}
      className="mx-auto max-w-4xl space-y-6 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-10"
    >
      {confirmationDialog}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full min-w-0 flex-col items-stretch gap-3 lg:flex-1">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="self-start justify-start gap-2 pl-0 has-[>svg]:pl-0"
          >
            <Link
              href="/notifications"
              onNavigate={(event) => {
                event.preventDefault();
                requestBack();
              }}
            >
              <ChevronLeft className="h-4 w-4" />
              Back to notifications
            </Link>
          </Button>
          <div className="w-full min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">Create Notification</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Compose a message for all users, selected roles, or a custom user list.
            </p>
          </div>
        </div>

        <div ref={headerActionsRef} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            disabled={!isDirty || createNotification.isPending}
            onClick={requestDiscard}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Discard
          </Button>
          <Button type="submit" disabled={createNotification.isPending}>
            {createNotification.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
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
                <Input
                  id="title"
                  placeholder="Enter the notification title"
                  {...form.register('title')}
                />
                {form.formState.errors.title ? (
                  <p className="text-xs text-red-500">{form.formState.errors.title.message}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Input
                  id="type"
                  placeholder="Example: ADMIN_ORDER_CREATED"
                  {...form.register('type')}
                />
                {form.formState.errors.type ? (
                  <p className="text-xs text-red-500">{form.formState.errors.type.message}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <Controller
                name="content"
                control={form.control}
                render={({ field }) => (
                  <RichTextEditor
                    value={field.value || ''}
                    onChange={field.onChange}
                    placeholder="Enter the message that recipients will see"
                    minHeight={160}
                  />
                )}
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
                        <SelectValue placeholder="Choose who will receive this notification" />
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
                  placeholder="Enter user IDs separated by commas"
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
              Optional key and value details attached to the notification for client handling.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {metadataFields.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid gap-3 rounded-lg border p-3 md:grid-cols-[1fr_1fr_auto]"
                >
                  <div className="space-y-2">
                    <Label htmlFor={`metadata-key-${field.id}`}>Key</Label>
                    <Input
                      id={`metadata-key-${field.id}`}
                      placeholder="Example: order_code"
                      value={field.key}
                      onChange={(event) =>
                        metadataFields.updateField(field.id, 'key', event.target.value)
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`metadata-value-${field.id}`}>Value</Label>
                    <Input
                      id={`metadata-value-${field.id}`}
                      placeholder="Example: ORD000001"
                      value={field.value}
                      onChange={(event) =>
                        metadataFields.updateField(field.id, 'value', event.target.value)
                      }
                    />
                  </div>

                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-10 w-10"
                      aria-label={`Remove metadata row ${index + 1}`}
                      onClick={() => metadataFields.removeField(field.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  {metadataFields.errors[field.id] ? (
                    <p className="text-xs text-red-500 md:col-span-3">
                      {metadataFields.errors[field.id]}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>

            <Button type="button" variant="outline" onClick={metadataFields.addField}>
              <Plus className="mr-2 h-4 w-4" />
              Add metadata
            </Button>
          </CardContent>
        </Card>
      </div>
      <MobileFormActions
        actionsRef={headerActionsRef}
        isDirty={isDirty}
        canSave={true}
        isSubmitting={createNotification.isPending}
        onBack={requestBack}
        onDiscard={requestDiscard}
        onSave={() => {
          void handleSave();
        }}
        saveLabel="Save"
        backLabel="Back to notifications"
      />
    </form>
  );
}
