'use client';

// A submit button that says what is happening while its server action runs.
// A draft takes the writer up to a minute: without this the button looks dead.

import { useFormStatus } from 'react-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function PendingButton({
  children,
  pending: pendingText,
  name,
  value,
  variant,
  size,
}: {
  children: React.ReactNode;
  pending: string;
  name?: string;
  value?: string;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm';
}) {
  const { pending, data } = useFormStatus();
  // With several buttons in one form, only the one pressed says it is working.
  const mine = pending && (!name || data?.get(name) === value);
  return (
    <Button type="submit" name={name} value={value} variant={variant} size={size} disabled={pending} aria-busy={mine}>
      {mine ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          {pendingText}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
