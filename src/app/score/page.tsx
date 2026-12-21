import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import StandaloneBar from '@/components/StandaloneBar';
import ConsentSettingsButton from '@/components/consent/ConsentSettingsButton';
import HybridScoreTool from '@/components/score/HybridScoreTool';
import { createMetadata } from '@/lib/seo';

// The Hybrid Athlete Score and Weakness Finder, the Instagram funnel. Its own
// matte-black look, so it carries StandaloneBar and its own legal links
// (standalone-pages.test.ts). The scoring is in
// src/lib/calculators/hybrid-score.ts, pinned by hybrid-score.test.ts; the
// email is the `hybrid_score` magnet in src/lib/magnets.ts.

export const metadata: Metadata = createMetadata({
  title: 'Hybrid Athlete Score and Weakness Finder',
  description:
    'Six benchmarks, one 0 to 100 Hybrid Score: your athlete archetype, a spider chart of running, erg and strength, and the one limiter to train first. Free, in under a minute.',
  path: '/score',
  image: '/score/og-image.png',
});

export default function ScorePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#111111] text-white">
      <StandaloneBar />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <div className="mx-auto w-full max-w-lg px-4 pb-14 pt-6">
          <header className="mb-6">
            <Link href="/" aria-label="HybridX home" className="inline-block">
              {/* The site's own logo (public/Full Logo (2).png), recoloured white for the dark page. */}
              <Image src="/score/hybridx-logo-white.png" alt="HybridX.club" width={1000} height={519} priority className="h-14 w-auto" />
            </Link>
            <h1 className="mt-4 font-headline text-3xl font-extrabold leading-tight">
              Your Hybrid Score, <span className="text-[#fadb5c]">and your weakest link</span>
            </h1>
            <p className="mt-3 font-body text-base text-[#A3A3A3]">
              Six benchmarks across running, the erg and strength, scored 0 to 100 against HYROX-level standards. You get your score, your
              athlete archetype and the one thing to train first.
            </p>
          </header>
          <HybridScoreTool />
        </div>
      </main>
      <footer className="border-t border-[#2A2A2A] px-4 py-8 text-center font-body text-xs text-[#A3A3A3]">
        <nav aria-label="Legal" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <a href="/privacy-policy" className="hover:text-white">
            Privacy notice
          </a>
          <a href="/terms" className="hover:text-white">
            Terms
          </a>
          <a href="/contact" className="hover:text-white">
            Contact
          </a>
          <ConsentSettingsButton className="hover:text-white" />
        </nav>
        <p className="mt-4">HybridX is independent and not affiliated with, sponsored or endorsed by HYROX.</p>
      </footer>
    </div>
  );
}
