'use client';

// The mobile menu: the two things most visitors want first (start a trial,
// find a plan), then one collapsible section per header group with a line on
// what each page gives, then the app and the watch. Everything comes from
// primaryNav (src/lib/site-nav.ts); add pages there, never here.

import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { SheetClose } from '@/components/ui/sheet';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import TrackedLink from '@/components/TrackedLink';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { APP_LOGIN_URL, APP_SIGNUP_URL } from '@/lib/app-links';
import type { NavEntry, NavLink } from '@/lib/site-nav';

function NewBadge() {
  return <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-foreground">New</span>;
}

function Row({ link, fresh, event }: { link: NavLink; fresh: boolean; event?: string }) {
  return (
    <SheetClose asChild>
      <TrackedLink
        href={link.href}
        event={event}
        eventParams={{ location: 'header_nav_mobile', label: link.label }}
        className="flex items-center justify-between gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-accent/10"
      >
        <span className="min-w-0">
          <span className="flex items-center font-body text-[15px] font-medium text-foreground">
            {link.label}
            {fresh && <NewBadge />}
          </span>
          {link.blurb && <span className="block text-xs text-muted-foreground">{link.blurb}</span>}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </TrackedLink>
    </SheetClose>
  );
}

export default function MobileNav({ items, fresh }: { items: NavEntry[]; fresh: string[] }) {
  const isFresh = (href: string) => fresh.includes(href);
  const groups = items.flatMap((e) => (e.kind === 'group' && e.links.length ? [e] : []));
  const links = items.flatMap((e) => (e.kind === 'link' ? [e] : []));
  const start = groups.flatMap((g) => g.links).find((l) => l.href === '/start');

  return (
    <nav aria-label="Mobile" className="flex flex-col">
      <div className="grid grid-cols-2 gap-2">
        <SheetClose asChild>
          <Button className="bg-accent font-headline text-accent-foreground hover:bg-accent/90" asChild>
            <TrackedLink href={APP_SIGNUP_URL} event="cta_app_click" eventParams={{ location: 'header_signup_mobile' }}>
              Free Trial <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </TrackedLink>
          </Button>
        </SheetClose>
        <SheetClose asChild>
          <Button variant="outline" className="font-headline" asChild>
            <a href={APP_LOGIN_URL}>Member Log In</a>
          </Button>
        </SheetClose>
      </div>

      {start && (
        <SheetClose asChild>
          <Link href={start.href} className="mt-3 block rounded-lg border-2 border-accent p-3">
            <span className="block font-headline font-bold text-foreground">Not sure where to start?</span>
            <span className="flex items-center text-sm text-muted-foreground">
              Find your plan in a few questions <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        </SheetClose>
      )}

      <Accordion type="single" collapsible className="mt-4">
        {groups.map((g) => (
          <AccordionItem key={g.label} value={g.label} className="border-border/40">
            <AccordionTrigger className="py-3 text-left hover:no-underline">
              <span>
                <span className="flex items-center font-headline text-lg text-primary">
                  {g.label}
                  {g.links.some((l) => isFresh(l.href)) && <NewBadge />}
                </span>
                {g.description && <span className="block text-xs font-normal text-muted-foreground">{g.description}</span>}
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-2">
              {g.links.map((l) => (
                <Row key={l.href} link={l} fresh={isFresh(l.href)} />
              ))}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      <div className="mt-2 space-y-1">
        {links.map((l) => (
          <Row key={l.href} link={l} fresh={isFresh(l.href)} event={l.href === '/app' ? 'cta_app_click' : undefined} />
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-border/40 pt-4">
        <span className="text-sm text-muted-foreground">Theme</span>
        <ThemeToggleButton />
      </div>
    </nav>
  );
}
