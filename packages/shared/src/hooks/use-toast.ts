import React from 'react';
import { toast as sonnerToast, Toaster, type ExternalToast, type ToasterProps } from 'sonner';

const defaultOptions: ExternalToast = {
  duration: 2000,
};

type ToastId = string | number;

interface ToastPromiseMessages<T> {
  loading: string;
  success: string | ((data: T) => string);
  error: string | ((err: unknown) => string);
}

interface ToastApi {
  success: (message: React.ReactNode, options?: ExternalToast) => ToastId;
  error: (message: React.ReactNode, options?: ExternalToast) => ToastId;
  info: (message: React.ReactNode, options?: ExternalToast) => ToastId;
  warning: (message: React.ReactNode, options?: ExternalToast) => ToastId;
  loading: (message: React.ReactNode, options?: ExternalToast) => ToastId;
  promise: <T>(
    promiseFn: Promise<T>,
    messages: ToastPromiseMessages<T>,
    options?: ExternalToast,
  ) => unknown;
  dismiss: (id?: ToastId) => void;
  raw: unknown;
}

type CallableToast = ((message: React.ReactNode, options?: ExternalToast) => ToastId) & ToastApi;

export const toastNotify: ToastApi = {
  success: (message: React.ReactNode, options?: ExternalToast) => {
    return sonnerToast.success(message, {
      ...defaultOptions,
      ...options,
    });
  },

  error: (message: React.ReactNode, options?: ExternalToast) => {
    return sonnerToast.error(message, {
      ...defaultOptions,
      ...options,
    });
  },

  info: (message: React.ReactNode, options?: ExternalToast) => {
    return sonnerToast.info(message, {
      ...defaultOptions,
      ...options,
    });
  },

  warning: (message: React.ReactNode, options?: ExternalToast) => {
    return sonnerToast.warning(message, {
      ...defaultOptions,
      ...options,
    });
  },

  loading: (message: React.ReactNode, options?: ExternalToast) => {
    return sonnerToast.loading(message, {
      ...defaultOptions,
      ...options,
    });
  },

  promise: <T>(
    promiseFn: Promise<T>,
    messages: ToastPromiseMessages<T>,
    options?: ExternalToast,
  ) => {
    return sonnerToast.promise(promiseFn, {
      ...messages,
      ...options,
    });
  },

  dismiss: (id?: string | number) => {
    sonnerToast.dismiss(id);
  },

  raw: sonnerToast,
};

const callableToast: CallableToast = Object.assign(
  (message: React.ReactNode, options?: ExternalToast) =>
    sonnerToast(message, { ...defaultOptions, ...options }),
  toastNotify,
);

export const useToast = () => {
  return toastNotify;
};

export default toastNotify;
export { callableToast as toast, Toaster };
export type { ExternalToast as ToastOptions, ToasterProps };
