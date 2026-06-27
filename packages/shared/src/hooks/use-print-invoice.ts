'use client';
import { useCallback, useState } from 'react';
import { http } from '../lib/http';
import { useToast } from './use-toast';

type InvoiceScope = 'admin' | 'customer';

interface PrintInvoiceInput {
  orderCode: string;
  scope?: InvoiceScope;
  endpoint?: string;
}

function buildInvoiceEndpoint({ orderCode, scope = 'customer', endpoint }: PrintInvoiceInput) {
  if (endpoint) {
    return endpoint;
  }

  const encodedOrderCode = encodeURIComponent(orderCode);

  if (scope === 'admin') {
    return `/order/admin/${encodedOrderCode}/invoice.pdf`;
  }

  return `/order/code/${encodedOrderCode}/invoice.pdf`;
}

function isIosDevice() {
  const { userAgent, platform, maxTouchPoints } = window.navigator;

  return /iPad|iPhone|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1);
}

export function usePrintInvoice() {
  const [isPrintingInvoice, setIsPrintingInvoice] = useState(false);
  const { error: toastError } = useToast();

  const printInvoice = useCallback(
    async (input: PrintInvoiceInput) => {
      if (!input.orderCode) return;

      const shouldOpenPdfDirectly = isIosDevice();
      const pdfViewer = shouldOpenPdfDirectly ? window.open('', '_blank') : null;

      setIsPrintingInvoice(true);

      try {
        const { data } = await http.get<Blob>(buildInvoiceEndpoint(input), {
          responseType: 'blob',
        });
        const pdfBlob = data instanceof Blob ? data : new Blob([data], { type: 'application/pdf' });
        const pdfUrl = URL.createObjectURL(pdfBlob);

        if (shouldOpenPdfDirectly) {
          if (pdfViewer) {
            pdfViewer.location.href = pdfUrl;
            window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 300_000);
          } else {
            window.location.assign(pdfUrl);
          }
          return;
        }

        const frame = document.createElement('iframe');

        frame.style.position = 'fixed';
        frame.style.right = '0';
        frame.style.bottom = '0';
        frame.style.width = '0';
        frame.style.height = '0';
        frame.style.border = '0';
        frame.src = pdfUrl;
        frame.onload = () => {
          frame.contentWindow?.focus();
          frame.contentWindow?.print();

          window.setTimeout(() => {
            URL.revokeObjectURL(pdfUrl);
            frame.remove();
          }, 60_000);
        };
        frame.onerror = () => {
          URL.revokeObjectURL(pdfUrl);
          frame.remove();
          toastError('Failed to print invoice');
        };

        document.body.appendChild(frame);
      } catch {
        pdfViewer?.close();
        toastError('Failed to print invoice');
      } finally {
        setIsPrintingInvoice(false);
      }
    },
    [toastError],
  );

  return {
    isPrintingInvoice,
    printInvoice,
  };
}
