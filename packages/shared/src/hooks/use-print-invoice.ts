'use client';
import { useCallback, useState } from 'react';
import { http } from '../lib/http';
import { sanitizeInvoiceFilenameSegment } from '../utils/invoice';
import { useToast } from './use-toast';
import { isMobileDevice } from './invoice-platform';

export { isIosDevice, isMobileDevice } from './invoice-platform';

type InvoiceScope = 'admin' | 'customer';

interface PrintInvoiceInput {
  orderCode: string;
  invoiceNumber?: string | null;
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

function buildInvoiceFilename({ orderCode, invoiceNumber }: PrintInvoiceInput) {
  const identifier = invoiceNumber?.trim() || orderCode;

  return `invoice-${sanitizeInvoiceFilenameSegment(identifier)}.pdf`;
}

export function usePrintInvoice() {
  const [isPrintingInvoice, setIsPrintingInvoice] = useState(false);
  const { error: toastError } = useToast();

  const printInvoice = useCallback(
    async (input: PrintInvoiceInput) => {
      if (!input.orderCode) return;

      setIsPrintingInvoice(true);
      const mobilePrintWindow = isMobileDevice() ? window.open('about:blank', '_blank') : null;

      try {
        const { data } = await http.get<Blob>(buildInvoiceEndpoint(input), {
          responseType: 'blob',
        });
        const pdfBlob = data instanceof Blob ? data : new Blob([data], { type: 'application/pdf' });
        const pdfFile = new File([pdfBlob], buildInvoiceFilename(input), {
          type: 'application/pdf',
        });
        const pdfUrl = URL.createObjectURL(pdfFile);

        if (isMobileDevice()) {
          if (mobilePrintWindow) {
            mobilePrintWindow.location.href = pdfUrl;
          } else {
            window.location.href = pdfUrl;
          }

          window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60_000);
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
        mobilePrintWindow?.close();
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
