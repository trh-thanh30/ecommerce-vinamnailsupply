'use client';

import { useUnsavedChangesGuard } from '@/app/hooks/use-unsaved-changes-guard';

import { useFormSave } from '@/app/hooks/use-form-save';

import { useUploadAsset } from '@/app/features/assets/hooks/use-assets';
import { useInvoicePreview } from '@/app/features/settings/hooks/use-settings';
import { invoiceSettingSchema, type InvoiceSettingFormValues } from '@/app/schema/settings.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  DEFAULT_INVOICE_SETTING_VALUES,
  DEFAULT_TEMPLATE_COLORS,
  INVOICE_COLOR_PRESETS,
  INVOICE_FONT_OPTIONS,
  INVOICE_TEMPLATE_OPTIONS,
  useDebounce,
  type InvoiceSetting,
} from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import {
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@repo/ui/dialog';
import { cn } from '@repo/ui/lib/utils';
import Image from 'next/image';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';

interface InvoiceSettingFormProps {
  setting?: InvoiceSetting;
  isLoading: boolean;
  isPending: boolean;
  onSubmit: (data: InvoiceSettingFormValues) => void;
}

export function InvoiceSettingForm({
  setting,
  isLoading,
  isPending,
  onSubmit,
}: InvoiceSettingFormProps) {
  const uploadLogo = useUploadAsset({ showSuccessToast: false });
  const form = useForm<InvoiceSettingFormValues>({
    resolver: zodResolver(invoiceSettingSchema),
    defaultValues: getDefaultValues(setting),
  });
  const values = form.watch();
  const serializedValues = JSON.stringify(values);
  const debouncedSerializedValues = useDebounce(serializedValues, 350);
  const previewValues = useMemo(
    () => JSON.parse(debouncedSerializedValues) as InvoiceSettingFormValues,
    [debouncedSerializedValues],
  );

  useEffect(() => {
    form.reset(getDefaultValues(setting));
  }, [form, setting]);

  useUnsavedChangesGuard({
    isDirty: form.formState.isDirty,
    isSubmitting: isPending || uploadLogo.isPending,
  });

  const handleSave = useFormSave(
    form.formState.isDirty,
    isLoading || isPending || uploadLogo.isPending,
    form.handleSubmit(onSubmit),
  );

  return (
    <div className="grid gap-6 pb-24 2xl:pb-0 2xl:grid-cols-[minmax(0,0.95fr)_minmax(640px,1.05fr)]">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Invoice Builder
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading || isPending}
              onClick={() => form.reset(getDefaultValues(setting))}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
          <CardDescription>
            Customize invoice content, labels, colors, and display options.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-6">
            <Section title="Business Content" icon={<FileText className="h-4 w-4" />}>
              <LogoUploadField
                disabled={isLoading || isPending || uploadLogo.isPending}
                isUploading={uploadLogo.isPending}
                value={values.logo_url ?? ''}
                onChange={(value) =>
                  form.setValue('logo_url', value || null, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  })
                }
                onUpload={(file) =>
                  uploadLogo.mutateAsync({
                    file,
                    params: {
                      type: 'IMAGE',
                      folder: 'invoice',
                      entityType: 'invoice-setting',
                    },
                  })
                }
              />
              <div className="grid gap-4 md:grid-cols-2">
                <Field name="brand_name" form={form} label="Brand Name">
                  <Input disabled={isLoading || isPending} {...form.register('brand_name')} />
                </Field>
                <Field name="contact_email" form={form} label="Contact Email">
                  <Input disabled={isLoading || isPending} {...form.register('contact_email')} />
                </Field>
              </div>
              <Field name="business_address" form={form} label="Business Address">
                <Textarea
                  disabled={isLoading || isPending}
                  {...form.register('business_address')}
                />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field name="seller_name" form={form} label="Seller Name">
                  <Input disabled={isLoading || isPending} {...form.register('seller_name')} />
                </Field>
                <Field name="payment_note" form={form} label="Payment Note">
                  <Input
                    disabled={isLoading || isPending}
                    placeholder="Optional"
                    {...form.register('payment_note')}
                  />
                </Field>
              </div>
              <Field name="footer_note" form={form} label="Footer Note">
                <Textarea disabled={isLoading || isPending} {...form.register('footer_note')} />
              </Field>
            </Section>

            <Section title="Labels" icon={<Type className="h-4 w-4" />}>
              <div className="grid gap-4 md:grid-cols-2">
                <Field name="invoice_title" form={form} label="Invoice Title">
                  <Input disabled={isLoading || isPending} {...form.register('invoice_title')} />
                </Field>
                <Field name="customer_label" form={form} label="Customer Label">
                  <Input disabled={isLoading || isPending} {...form.register('customer_label')} />
                </Field>
                <Field name="invoice_number_label" form={form} label="Number Label">
                  <Input
                    disabled={isLoading || isPending}
                    {...form.register('invoice_number_label')}
                  />
                </Field>
                <Field name="invoice_date_label" form={form} label="Date Label">
                  <Input
                    disabled={isLoading || isPending}
                    {...form.register('invoice_date_label')}
                  />
                </Field>
                <Field name="payment_label" form={form} label="Payment Label">
                  <Input disabled={isLoading || isPending} {...form.register('payment_label')} />
                </Field>
                <Field name="products_label" form={form} label="Products Label">
                  <Input disabled={isLoading || isPending} {...form.register('products_label')} />
                </Field>
                <Field name="price_label" form={form} label="Price Label">
                  <Input disabled={isLoading || isPending} {...form.register('price_label')} />
                </Field>
                <Field name="quantity_label" form={form} label="Quantity Label">
                  <Input disabled={isLoading || isPending} {...form.register('quantity_label')} />
                </Field>
                <Field name="amount_label" form={form} label="Amount Label">
                  <Input disabled={isLoading || isPending} {...form.register('amount_label')} />
                </Field>
                <Field name="sold_by_label" form={form} label="Sold By Label">
                  <Input disabled={isLoading || isPending} {...form.register('sold_by_label')} />
                </Field>
                <Field name="subtotal_label" form={form} label="Subtotal Label">
                  <Input disabled={isLoading || isPending} {...form.register('subtotal_label')} />
                </Field>
                <Field name="discount_label" form={form} label="Discount Label">
                  <Input disabled={isLoading || isPending} {...form.register('discount_label')} />
                </Field>
                <Field name="shipping_label" form={form} label="Shipping Label">
                  <Input disabled={isLoading || isPending} {...form.register('shipping_label')} />
                </Field>
                <Field name="grand_total_label" form={form} label="Grand Total Label">
                  <Input
                    disabled={isLoading || isPending}
                    {...form.register('grand_total_label')}
                  />
                </Field>
              </div>
            </Section>

            <Section title="Style & Options" icon={<Palette className="h-4 w-4" />}>
              <div className="grid gap-4 md:grid-cols-2">
                <TemplateSelect disabled={isLoading || isPending} form={form} />
                <Field name="font_family" form={form} label="Font">
                  <select
                    disabled={isLoading || isPending}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    {...form.register('font_family')}
                  >
                    {INVOICE_FONT_OPTIONS.map((font) => (
                      <option key={font} value={font}>
                        {font}
                      </option>
                    ))}
                  </select>
                </Field>
                <TemplateColorSection form={form} disabled={isLoading || isPending} />
              </div>
              <div className="grid gap-3">
                <ToggleField
                  checked={values.show_sku}
                  disabled={isLoading || isPending}
                  label="Show item SKU"
                  onChange={(checked) => form.setValue('show_sku', checked, { shouldDirty: true })}
                />
              </div>
            </Section>

            <div className="flex justify-stretch pt-2 sm:justify-end">
              <Button type="submit" disabled={isLoading || isPending} className="w-full sm:w-auto">
                {isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Invoice Template
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Floating Preview Button for Mobile/Tablet */}
      <div className="fixed bottom-6 right-6 z-40 2xl:hidden">
        <Dialog>
          <DialogTrigger asChild>
            <Button
              type="button"
              size="lg"
              className="h-14 w-14 rounded-full shadow-2xl transition-transform hover:scale-110 active:scale-95"
            >
              <Eye className="h-6 w-6" />
            </Button>
          </DialogTrigger>
          <DialogContent className="w-screen h-[100dvh] max-w-none m-0 border-none rounded-none flex flex-col p-0 overflow-hidden z-[100]">
            <div className="flex items-center p-4 border-b bg-background">
              <div className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                <DialogTitle className="font-semibold text-lg m-0">Live Preview</DialogTitle>
              </div>
            </div>
            <div className="flex-1 bg-surface-subtle p-2 overflow-auto">
              <InvoicePreview values={previewValues} isMobileModal />
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="hidden 2xl:block overflow-hidden h-fit sticky top-6">
        <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Live Preview
            </CardTitle>
            <CardDescription>
              Preview uses sample order data and follows the generated PDF layout.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="overflow-auto bg-surface-subtle p-4 h-full min-h-[760px]">
          <InvoicePreview values={previewValues} />
        </CardContent>
      </Card>
    </div>
  );
}

function TemplateSelect({
  disabled,
  form,
}: {
  disabled: boolean;
  form: ReturnType<typeof useForm<InvoiceSettingFormValues>>;
}) {
  return (
    <Field name="template_key" form={form} label="Template">
      <select
        disabled={disabled}
        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        {...form.register('template_key')}
      >
        {INVOICE_TEMPLATE_OPTIONS.map((template) => (
          <option key={template.value} value={template.value}>
            {template.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

function InvoicePreview({
  values,
  isMobileModal,
}: {
  values: InvoiceSettingFormValues;
  isMobileModal?: boolean;
}) {
  const { data: html, isError, isLoading } = useInvoicePreview(values);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const targetWidth = values.template_key === 'receipt' ? 320 : 800;

  useEffect(() => {
    if (!containerRef.current) return;

    const updateScale = () => {
      const containerWidth = containerRef.current?.offsetWidth ?? 0;

      if (containerWidth < targetWidth && containerWidth > 0) {
        setScale(containerWidth / targetWidth);
      } else {
        setScale(1);
      }
    };

    const observer = new ResizeObserver(updateScale);
    observer.observe(containerRef.current);
    updateScale();

    return () => observer.disconnect();
  }, [html, targetWidth]);

  if (isLoading && !html) {
    return (
      <div className="flex min-h-120 items-center justify-center rounded-md border bg-background text-sm text-muted-foreground">
        Rendering preview...
      </div>
    );
  }
  if (isError) {
    return (
      <div className="flex min-h-120 items-center justify-center rounded-md border bg-background text-sm text-red-500">
        Unable to render invoice preview.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative flex items-start justify-center overflow-hidden',
        isMobileModal ? 'h-full w-full py-4' : 'h-[760px] w-full',
      )}
    >
      <div
        style={{
          width: `${targetWidth}px`,
          transform: `scale(${scale})`,
          transformOrigin: 'top center',
          transition: 'transform 0.2s ease-out',
        }}
        className="shrink-0"
      >
        <iframe
          title="Invoice preview"
          sandbox=""
          srcDoc={html}
          className="h-[1050px] w-full rounded-md border bg-white shadow-xl"
        />
      </div>
    </div>
  );
}

function Section({
  children,
  icon,
  title,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        {icon}
        {title}
      </div>
      {children}
    </section>
  );
}

function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className="min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
    />
  );
}

function Field({
  children,
  form,
  label,
  name,
}: {
  children: React.ReactNode;
  form: ReturnType<typeof useForm<InvoiceSettingFormValues>>;
  label: string;
  name: keyof InvoiceSettingFormValues;
}) {
  const error = form.formState.errors[name];

  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error && <p className="text-xs text-red-500">{String(error.message)}</p>}
    </div>
  );
}

// â”€â”€ Per-template color section â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type ColorDimension = 'primary' | 'secondary' | 'accent';

const COLOR_DIMENSION_LABELS: Record<ColorDimension, { label: string; hint: string }> = {
  primary: { label: 'Primary Color', hint: 'Main text, borders, and accents' },
  secondary: { label: 'Secondary Color', hint: 'Muted text and sub-labels' },
  accent: { label: 'Accent / Background', hint: 'Table header bg, totals block' },
};

function TemplateColorSection({
  form,
  disabled,
}: {
  form: ReturnType<typeof useForm<InvoiceSettingFormValues>>;
  disabled: boolean;
}) {
  const selectedTemplate = form.watch('template_key');

  return (
    <>
      <div className="col-span-2 hidden md:flex items-center justify-between rounded-md border border-border bg-surface-subtle px-3 py-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Palette className="h-3.5 w-3.5 shrink-0" />
          <span>
            Colors below apply only to the{' '}
            <span className="font-semibold capitalize text-foreground">{selectedTemplate}</span>{' '}
            template.
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 px-2 text-[11px] hover:bg-muted"
          onClick={() => {
            const defaults = DEFAULT_TEMPLATE_COLORS[selectedTemplate];
            form.setValue(`template_colors.${selectedTemplate}`, defaults, {
              shouldDirty: true,
              shouldTouch: true,
              shouldValidate: true,
            });
          }}
        >
          <RotateCcw className="h-3 w-3" />
          Reset Template Colors
        </Button>
      </div>

      <div className="col-span-2 space-y-2.5">
        <div className="flex items-center justify-between">
          <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
            Quick Presets
          </Label>
        </div>
        <Select
          disabled={disabled}
          onValueChange={(id) => {
            const preset = INVOICE_COLOR_PRESETS.find((p) => p.id === id);
            if (preset) {
              form.setValue(`template_colors.${selectedTemplate}.primary`, preset.colors.primary, {
                shouldDirty: true,
              });
              form.setValue(
                `template_colors.${selectedTemplate}.secondary`,
                preset.colors.secondary,
                { shouldDirty: true },
              );
              form.setValue(`template_colors.${selectedTemplate}.accent`, preset.colors.accent, {
                shouldDirty: true,
              });
            }
          }}
        >
          <SelectTrigger className="h-9 w-full bg-background">
            <SelectValue placeholder="Choose a color theme..." />
          </SelectTrigger>
          <SelectContent>
            {INVOICE_COLOR_PRESETS.map((preset) => (
              <SelectItem key={preset.id} value={preset.id}>
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-1.5">
                    <div
                      className="h-3.5 w-3.5 rounded-full border border-background"
                      style={{ backgroundColor: preset.colors.primary }}
                    />
                    <div
                      className="h-3.5 w-3.5 rounded-full border border-background"
                      style={{ backgroundColor: preset.colors.secondary }}
                    />
                    <div
                      className="h-3.5 w-3.5 rounded-full border border-background"
                      style={{ backgroundColor: preset.colors.accent }}
                    />
                  </div>
                  <span className="text-xs font-medium">{preset.label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="col-span-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {(['primary', 'secondary', 'accent'] as ColorDimension[]).map((dim) => (
          <TemplateColorField
            key={`${selectedTemplate}-${dim}`}
            form={form}
            disabled={disabled}
            templateKey={selectedTemplate}
            dimension={dim}
            label={COLOR_DIMENSION_LABELS[dim].label}
            hint={COLOR_DIMENSION_LABELS[dim].hint}
          />
        ))}
      </div>
    </>
  );
}

function TemplateColorField({
  form,
  disabled,
  templateKey,
  dimension,
  label,
  hint,
}: {
  form: ReturnType<typeof useForm<InvoiceSettingFormValues>>;
  disabled: boolean;
  templateKey: 'default' | 'modern' | 'receipt';
  dimension: ColorDimension;
  label: string;
  hint?: string;
}) {
  const path = `template_colors.${templateKey}.${dimension}` as const;
  const fieldValue =
    (form.watch(`template_colors.${templateKey}`) as Record<string, string>)?.[dimension] ??
    '#111827';
  const [textValue, setTextValue] = useState(fieldValue);

  useEffect(() => {
    setTextValue(fieldValue);
  }, [fieldValue]);

  const setColorValue = (value: string, shouldValidate = true) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (form.setValue as any)(path, value, { shouldDirty: true, shouldTouch: true, shouldValidate });
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.trim();
    setTextValue(value);
    const normalized = normalizeHexColor(value);
    if (normalized) setColorValue(normalized);
  };

  const handleTextBlur = () => {
    const normalized = normalizeHexColor(textValue);
    if (normalized) {
      setTextValue(normalized);
      setColorValue(normalized);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (form.trigger as any)(path);
  };

  const defaultValue = DEFAULT_TEMPLATE_COLORS[templateKey][dimension];
  const isDirty = fieldValue.toUpperCase() !== defaultValue.toUpperCase();
  const pickerValue = normalizeHexColor(fieldValue) ?? '#000000';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <Label className="text-sm">{label}</Label>
          {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
        </div>
        {isDirty && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            className="h-6 gap-1 px-1.5 text-[10px] text-muted-foreground hover:text-foreground"
            onClick={() => {
              setTextValue(defaultValue);
              setColorValue(defaultValue);
            }}
          >
            <RotateCcw className="h-2.5 w-2.5" />
            Reset
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Input
          type="color"
          disabled={disabled}
          value={pickerValue}
          onChange={(e) => {
            setTextValue(e.target.value);
            setColorValue(e.target.value);
          }}
          className="h-10 w-12 shrink-0 cursor-pointer p-1 disabled:cursor-not-allowed"
          aria-label={`Select ${label}`}
        />
        <Input
          disabled={disabled}
          value={textValue}
          onChange={handleTextChange}
          onBlur={handleTextBlur}
          placeholder="#111827"
          spellCheck={false}
          className="font-mono uppercase"
          aria-label={`${label} hex code`}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {INVOICE_COLOR_SWATCHES.map((color) => (
          <button
            key={color}
            type="button"
            disabled={disabled}
            onClick={() => {
              setTextValue(color);
              setColorValue(color);
            }}
            className="h-6 w-6 rounded-full border border-input ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: color }}
            aria-label={`Use color ${color}`}
          />
        ))}
      </div>
    </div>
  );
}

function LogoUploadField({
  disabled,
  isUploading,
  onChange,
  onUpload,
  value,
}: {
  disabled: boolean;
  isUploading: boolean;
  onChange: (value: string) => void;
  onUpload: (file: File) => Promise<{ data?: { url?: string } }>;
  value: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (file: File | null) => {
    if (!file) return;

    try {
      const uploaded = await onUpload(file);
      const uploadedUrl = uploaded.data?.url;
      if (uploadedUrl) {
        onChange(uploadedUrl);
      }
    } catch {
      // Upload hook owns the error toast.
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-md border bg-surface-subtle p-4 sm:flex-row sm:items-center">
      <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-background">
        {value ? (
          <Image
            src={value}
            alt="Invoice logo preview"
            width={112}
            height={80}
            unoptimized
            className="h-full w-full object-contain p-2"
          />
        ) : (
          <ImageIcon className="h-8 w-8 text-muted-foreground" />
        )}
      </div>
      <div className="min-w-0 flex-1 overflow-hidden space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            {isUploading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="mr-2 h-4 w-4" />
            )}
            Upload Logo
          </Button>
          {value ? (
            <Button type="button" variant="ghost" disabled={disabled} onClick={() => onChange('')}>
              <X className="mr-2 h-4 w-4" />
              Remove
            </Button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            void handleFileChange(event.currentTarget.files?.[0] ?? null);
            event.currentTarget.value = '';
          }}
        />
        {value ? (
          <p className="break-all text-xs text-muted-foreground" title={value}>
            {value.split('/').pop() ?? value}
          </p>
        ) : null}
      </div>
    </div>
  );
}

const INVOICE_COLOR_SWATCHES = [
  '#111827',
  '#374151',
  '#0F766E',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#DC2626',
  '#D97706',
  '#16A34A',
] as const;

function normalizeHexColor(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmedValue = value.trim();
  const valueWithPrefix = trimmedValue.startsWith('#') ? trimmedValue : `#${trimmedValue}`;

  if (!/^#[0-9a-fA-F]{6}$/.test(valueWithPrefix)) {
    return null;
  }

  return valueWithPrefix.toUpperCase();
}

function ToggleField({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 rounded-md border px-3 text-sm">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}

function getDefaultValues(setting?: InvoiceSetting): InvoiceSettingFormValues {
  const defaults = DEFAULT_INVOICE_SETTING_VALUES;
  const savedColors = setting?.template_colors as typeof defaults.template_colors | undefined;

  return {
    template_key: setting?.template_key ?? defaults.template_key,
    brand_name: setting?.brand_name ?? defaults.brand_name,
    logo_url: setting?.logo_url ?? defaults.logo_url,
    business_address: setting?.business_address ?? defaults.business_address,
    contact_email: setting?.contact_email ?? defaults.contact_email,
    seller_name: setting?.seller_name ?? defaults.seller_name,
    footer_note: setting?.footer_note ?? defaults.footer_note,
    payment_note: setting?.payment_note ?? '',
    invoice_title: setting?.invoice_title ?? defaults.invoice_title,
    invoice_number_label: setting?.invoice_number_label ?? defaults.invoice_number_label,
    invoice_date_label: setting?.invoice_date_label ?? defaults.invoice_date_label,
    customer_label: setting?.customer_label ?? defaults.customer_label,
    payment_label: setting?.payment_label ?? defaults.payment_label,
    products_label: setting?.products_label ?? defaults.products_label,
    price_label: setting?.price_label ?? defaults.price_label,
    quantity_label: setting?.quantity_label ?? defaults.quantity_label,
    amount_label: setting?.amount_label ?? defaults.amount_label,
    subtotal_label: setting?.subtotal_label ?? defaults.subtotal_label,
    discount_label: setting?.discount_label ?? defaults.discount_label,
    shipping_label: setting?.shipping_label ?? defaults.shipping_label,
    grand_total_label: setting?.grand_total_label ?? defaults.grand_total_label,
    sold_by_label: setting?.sold_by_label ?? defaults.sold_by_label,
    template_colors: {
      default: { ...defaults.template_colors.default, ...(savedColors?.default ?? {}) },
      modern: { ...defaults.template_colors.modern, ...(savedColors?.modern ?? {}) },
      receipt: { ...defaults.template_colors.receipt, ...(savedColors?.receipt ?? {}) },
    },
    font_family: setting?.font_family ?? defaults.font_family,
    show_sku: setting?.show_sku ?? defaults.show_sku,
    show_payment_status: setting?.show_payment_status ?? defaults.show_payment_status,
  };
}
