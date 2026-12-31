'use client';

import { startTransition, useEffect, useRef, type FormEvent } from 'react';
import Link from 'next/link';
import { MarketingOptIn } from '@/components/MarketingOptIn';
import { useMagnetCapture } from '@/hooks/use-magnet-capture';
import type { ResetVersion } from '@/lib/january-reset';
import { RESET_COPY } from './content';
import ResetDownloads from './ResetDownloads';
import styles from './january-reset.module.css';

/**
 * January Reset's email capture. The choice of version is made above the form,
 * so it arrives as a prop and is posted as a hidden field; once an address has
 * been given, changing it changes the links without asking again.
 */
export default function JanuaryResetForm({ version }: { version: ResetVersion }) {
  const capture = useMagnetCapture('january_reset', 'hero');
  const emailRef = useRef<HTMLInputElement>(null);
  const sentRef = useRef<HTMLDivElement>(null);
  const wasPending = useRef(false);

  const { isPending, succeeded } = capture;
  // The last error is stale while a new attempt is on its way.
  const error = isPending ? '' : capture.error;

  // When the server answers, take the visitor to the answer: the files, or the field to put right.
  useEffect(() => {
    if (wasPending.current && !isPending) (succeeded ? sentRef : emailRef).current?.focus();
    wasPending.current = isPending;
  }, [isPending, succeeded]);

  // React 19 resets a form once its action has run, which would clear the
  // address and untick the marketing box when the server returns an error, and
  // the visitor's yes would be lost. Running the action from here keeps both.
  // `action` stays on the form for a submit that beats the page's JavaScript.
  function submit(event: FormEvent<HTMLFormElement>) {
    capture.onSubmit(event);
    if (event.defaultPrevented) {
      emailRef.current?.focus();
      return;
    }
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => capture.formAction(data));
  }

  if (succeeded) {
    return (
      <div ref={sentRef} tabIndex={-1} role="status" className={styles.get}>
        <p className={styles.sentTitle}>Your January Reset is ready</p>
        <ResetDownloads version={version} placement="hero" />
        <p className={styles.small}>
          We have also emailed you a link. If it is not there in a few minutes, check your spam folder.
        </p>
      </div>
    );
  }

  return (
    <form action={capture.formAction} onSubmit={submit} noValidate className={styles.get}>
      {/* Honeypot. Off-screen rather than display:none, and hidden from assistive technology. */}
      <div className={styles.honeypot} aria-hidden="true">
        <label htmlFor="january-reset-company">Company</label>
        <input id="january-reset-company" type="text" name="company" tabIndex={-1} autoComplete="off" />
      </div>
      {Object.entries(capture.hiddenFields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <input type="hidden" name="version" value={version} />

      <div>
        <label className={styles.fieldLabel} htmlFor="january-reset-email">
          Your email address
        </label>
        <input
          ref={emailRef}
          id="january-reset-email"
          className={styles.email}
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          required
          onFocus={capture.onFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'january-reset-error' : undefined}
        />
        <div id="january-reset-error" aria-live="polite">
          {error ? <p className={styles.error}>{error}</p> : null}
        </div>
      </div>

      <MarketingOptIn className={styles.optIn} />

      <button type="submit" className={styles.button} disabled={isPending}>
        {isPending ? 'Sending…' : `Send me the ${RESET_COPY[version].name}`}
      </button>
      <p className={styles.small}>
        Free. We send the files either way. See our <Link href="/privacy-policy">privacy notice</Link>.
      </p>
    </form>
  );
}
