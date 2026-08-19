export interface SendEmailJobData {
  kind?: 'send-email';
  to: string;
  subject?: string;
  text?: string;
  html?: string;
  template?: string;
  context?: Record<string, any>;
  idempotencyKey?: string;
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
