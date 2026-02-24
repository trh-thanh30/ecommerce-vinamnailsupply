import toast, { type ToastOptions, Toaster } from 'react-hot-toast';

// ─── Toast Defaults ────────────────────────────────────────────────────────────

const defaultOptions: ToastOptions = {
  duration: 4000,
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

// ─── useToast Hook ─────────────────────────────────────────────────────────────

export const useToast = () => {
  const success = (message: string, options?: ToastOptions) => {
    toast.success(message, {
      ...defaultOptions,
      ...options,
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid oklch(0.627 0.194 149.214)', // Success green
        ...options?.style,
      },
    });
  };

  const error = (message: string, options?: ToastOptions) => {
    toast.error(message, {
      ...defaultOptions,
      ...options,
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid var(--destructive)',
        ...options?.style,
      },
    });
  };

  const info = (message: string, options?: ToastOptions) => {
    toast(message, {
      ...defaultOptions,
      ...options,
      icon: 'ℹ️',
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid var(--primary)',
        ...options?.style,
      },
    });
  };

  const warning = (message: string, options?: ToastOptions) => {
    toast(message, {
      ...defaultOptions,
      ...options,
      icon: '⚠️',
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid oklch(0.769 0.188 70.08)', // Warning orange/yellow
        ...options?.style,
      },
    });
  };

  const loading = (message: string, options?: ToastOptions) => {
    return toast.loading(message, {
      ...defaultOptions,
      ...options,
      style: {
        ...defaultOptions.style,
        borderLeft: '4px solid var(--muted-foreground)',
        ...options?.style,
      },
    });
  };

  const promise = <T>(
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
  };

  const dismiss = (id?: string) => {
    toast.dismiss(id);
  };

  return {
    success,
    error,
    info,
    warning,
    loading,
    promise,
    dismiss,
    toast, // expose raw toast for advanced usage
  };
};

// ─── Re-export Toaster component for use in root layout ───────────────────────

export { Toaster };
export type { ToastOptions };
