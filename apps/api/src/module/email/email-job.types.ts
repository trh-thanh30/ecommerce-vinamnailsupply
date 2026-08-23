export interface OrderInvoiceEmailDeliveryTracking {
  type: 'order-invoice';
  orderId: string;
  invoiceNumber: string;
  trackingId: string;
  revisionId?: string | null;
}

export interface SendEmailJobData {
  kind?: 'send-email';
  to: string;
  subject?: string;
  text?: string;
  html?: string;
  template?: string;
  context?: Record<string, any>;
  idempotencyKey?: string;
  deliveryTracking?: OrderInvoiceEmailDeliveryTracking;
  deliveryAcceptedAt?: string;
}

export type AuthRecoveryJobInput =
  | {
      action: 'forgot-password' | 'request-verification';
      email: string;
    }
  | {
      action: 'resend-verification';
      sessionId: string;
    };

export type AuthRecoveryJobData = AuthRecoveryJobInput & {
  kind: 'auth-recovery';
};

export type EmailQueueJobData = SendEmailJobData | AuthRecoveryJobData;
