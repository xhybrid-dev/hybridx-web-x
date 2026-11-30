'use client';

import { trackEvent } from '@/lib/analytics';
import { APP } from '@/lib/facts/product';
import { cn } from '@/lib/utils';

interface AppStoreBadgeProps {
  /** For analytics: where on the site the badge was pressed. */
  location: string;
  /** Badge height in px; the width follows Apple's proportions. */
  height?: number;
  className?: string;
}

/**
 * Apple's black "Download on the App Store" badge, linking to the iPhone app.
 * Drawn to Apple's artwork (black fill, grey keyline, white Apple mark and
 * type), which works on light and dark backgrounds alike. Renders nothing if
 * the iOS app is ever withdrawn (APP.availability.ios).
 *
 * No `src` and no UTM tags go on this link: the App Store ignores them, and a
 * sign-up made on the phone is credited by the app itself.
 */
export default function AppStoreBadge({ location, height = 48, className }: AppStoreBadgeProps) {
  if (!APP.availability.ios) return null;
  const width = Math.round((height * 120) / 40);
  return (
    <a
      href={APP.appStoreUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Download the HybridX app on the App Store"
      onClick={() => trackEvent('cta_app_store_click', { location })}
      className={cn(
        'inline-block shrink-0 rounded-[10px] transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        className,
      )}
    >
      <svg width={width} height={height} viewBox="0 0 120 40" role="img" aria-hidden="true" focusable="false">
        <rect x="0.5" y="0.5" width="119" height="39" rx="6.5" fill="#000" stroke="#A6A6A6" />
        <path
          fill="#fff"
          d="M24.77 20.3a4.95 4.95 0 0 1 2.36-4.15 5.07 5.07 0 0 0-4-2.16c-1.68-.18-3.31 1-4.17 1-.87 0-2.19-.98-3.61-.95a5.32 5.32 0 0 0-4.48 2.73c-1.93 3.35-.49 8.27 1.36 10.98.93 1.33 2.01 2.81 3.43 2.75 1.39-.06 1.91-.88 3.58-.88 1.66 0 2.14.88 3.59.85 1.49-.02 2.43-1.33 3.32-2.67a10.96 10.96 0 0 0 1.52-3.09 4.78 4.78 0 0 1-2.9-4.41ZM22.04 12.21a4.87 4.87 0 0 0 1.11-3.49 4.96 4.96 0 0 0-3.21 1.66 4.64 4.64 0 0 0-1.14 3.36 4.1 4.1 0 0 0 3.24-1.53Z"
        />
        <text x="34.5" y="15.2" fill="#fff" fontFamily="-apple-system, 'SF Pro Text', 'Helvetica Neue', Helvetica, Arial, sans-serif" fontSize="7.2" letterSpacing="0.1">
          Download on the
        </text>
        <text x="33.8" y="30.2" fill="#fff" fontFamily="-apple-system, 'SF Pro Display', 'Helvetica Neue', Helvetica, Arial, sans-serif" fontSize="15.6" fontWeight="600" letterSpacing="-0.35">
          App Store
        </text>
      </svg>
    </a>
  );
}
