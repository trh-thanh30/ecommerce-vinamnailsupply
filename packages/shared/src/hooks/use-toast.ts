import React from 'react';
import toast, { type ToastOptions, Toaster } from 'react-hot-toast';

// ─── Toast Defaults ────────────────────────────────────────────────────────────

const defaultOptions: ToastOptions = {
  duration: 2000,
  position: 'top-right',
  style: {
    background: 'var(--card)',
    color: 'var(--card-foreground)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    padding: '12px 16px',
    fontSize: '0.875rem',
    fontWeight: 500,
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  },
};

// ─── Styled Toast Functions ──────────────────────────────────────────────────

export const toastNotify = {
  success: (message: React.ReactNode, options?: ToastOptions) => {
    toast.success(message as any, {
      ...defaultOptions,
      ...options,
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid oklch(0.627 0.194 149.214)', // Success green
        ...options?.style,
      },
    });
  },

  error: (message: React.ReactNode, options?: ToastOptions) => {
    toast.error(message as any, {
      ...defaultOptions,
      ...options,
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid var(--destructive)',
        ...options?.style,
      },
    });
  },

  info: (message: React.ReactNode, options?: ToastOptions) => {
    toast(message as any, {
      ...defaultOptions,
      ...options,
      icon: 'ℹ️',
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid var(--primary)',
        ...options?.style,
      },
    });
  },

  warning: (message: React.ReactNode, options?: ToastOptions) => {
    toast(message as any, {
      ...defaultOptions,
      ...options,
      icon: '⚠️',
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid oklch(0.769 0.188 70.08)', // Warning orange/yellow
        ...options?.style,
      },
    });
  },

  loading: (message: React.ReactNode, options?: ToastOptions) => {
    return toast.loading(message as any, {
      ...defaultOptions,
      ...options,
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid var(--muted-foreground)',
        ...options?.style,
      },
    });
  },

  promise: <T>(
    promiseFn: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((err: unknown) => string);
    },
    options?: ToastOptions,
  ) => {
    return toast.promise(promiseFn, messages, {
      ...defaultOptions,
      ...options,
      style: {
        ...defaultOptions.style,
        ...options?.style,
      },
    });
  },

  dismiss: (id?: string) => {
    toast.dismiss(id);
  },

  raw: toast,
};

// ─── useToast Hook ─────────────────────────────────────────────────────────────

export const useToast = () => {
  return toastNotify;
};

// ─── Exports ──────────────────────────────────────────────────────────────────

export default toastNotify;
export { Toaster };
export type { ToastOptions };
