import toast, { type ToastOptions, Toaster } from 'react-hot-toast';

// ─── Toast Defaults ────────────────────────────────────────────────────────────

const defaultOptions: ToastOptions = {
  duration: 3000,
  position: 'top-right',
};

// ─── useToast Hook ─────────────────────────────────────────────────────────────

export const useToast = () => {
  const success = (message: string, options?: ToastOptions) => {
    toast.success(message, { ...defaultOptions, ...options });
  };

  const error = (message: string, options?: ToastOptions) => {
    toast.error(message, { ...defaultOptions, ...options });
  };

  const info = (message: string, options?: ToastOptions) => {
    toast(message, {
      ...defaultOptions,
      ...options,
      icon: 'ℹ️',
    });
  };

  const warning = (message: string, options?: ToastOptions) => {
    toast(message, {
      ...defaultOptions,
      ...options,
      icon: '⚠️',
      style: {
        background: '#fffbeb',
        color: '#92400e',
        border: '1px solid #fcd34d',
      },
    });
  };

  const loading = (message: string, options?: ToastOptions) => {
    return toast.loading(message, { ...defaultOptions, ...options });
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
    return toast.promise(promiseFn, messages, { ...defaultOptions, ...options });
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
