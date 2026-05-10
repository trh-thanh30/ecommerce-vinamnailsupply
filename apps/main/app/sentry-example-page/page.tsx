'use client';

import * as Sentry from '@sentry/nextjs';
import { useState } from 'react';

export default function SentryExamplePage() {
  const [triggered, setTriggered] = useState(false);

  const triggerClientError = () => {
    setTriggered(true);
    Sentry.captureException(new Error('Sentry FE Client Test — main storefront'));
  };

  const triggerUncaught = () => {
    // @ts-expect-error intentional test
    myUndefinedFunction();
  };

  return (
    <main style={{ padding: '2rem', fontFamily: 'sans-serif', maxWidth: 600 }}>
      <h1>Sentry Verification Page</h1>
      <p>
        Click a button to send a test event to Sentry, then check your <strong>Issues</strong>{' '}
        dashboard.
      </p>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
        <button
          onClick={triggerClientError}
          style={{
            padding: '0.75rem 1.5rem',
            background: '#e74c3c',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 16,
          }}
        >
          {triggered ? '✅ Sent captureException' : 'Send captureException'}
        </button>

        <button
          onClick={triggerUncaught}
          style={{
            padding: '0.75rem 1.5rem',
            background: '#c0392b',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 16,
          }}
        >
          Trigger uncaught error
        </button>
      </div>

      <p style={{ marginTop: '2rem', color: '#666', fontSize: 14 }}>
        ⚠️ Delete this page after verification: <code>app/sentry-example-page/</code>
      </p>
    </main>
  );
}
