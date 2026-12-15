'use client';

import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The marketing opt-in on every form that trades a file for an address.
 *
 * Unticked, and never pre-ticked: the file is sent whether or not it is
 * ticked, so asking for a download is not agreeing to marketing (UK GDPR
 * Art 7(4); PECR reg 22). Its value reaches the lead as `marketingOptIn` and
 * the mailing system as `consent`, and nothing mails a lead that left it
 * unticked. `marketing-opt-in.test.ts` holds every form to this.
 */
export const MARKETING_OPT_IN_LABEL = 'Also send me HybridX training emails. Unsubscribe any time.';

export function MarketingOptIn({
  label = MARKETING_OPT_IN_LABEL,
  className,
}: {
  label?: ReactNode;
  className?: string;
}) {
  // Generated, not passed in: a page can hold the same form twice (the ATHX
  // page does), and two boxes sharing an id would tick each other's label.
  const id = useId();
  return (
    <div className={cn('flex items-start gap-2.5 text-left', className)}>
      <input
        id={id}
        type="checkbox"
        name="marketingOptIn"
        value="yes"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-current"
      />
      <label htmlFor={id} className="cursor-pointer">
        {label}
      </label>
    </div>
  );
}
