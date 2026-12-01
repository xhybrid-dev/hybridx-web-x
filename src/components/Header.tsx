import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { Menu, ChevronDown, ArrowRight } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import TrackedLink from '@/components/TrackedLink';
import { APP_LOGIN_URL, APP_SIGNUP_URL } from '@/lib/app-links';
import { isNew, primaryNav } from '@/lib/site-nav';
import MobileNav from '@/components/MobileNav';

const triggerClass =
  'flex items-center transition-colors hover:bg-accent focus:bg-accent text-foreground/80 hover:text-accent-foreground focus:text-accent-foreground font-body px-2 lg:px-3 py-2 text-sm';

export default function Header() {
  const navItems = primaryNav();
  // Pages new to the menu, badged in both menus (NEW_FOR_DAYS in site-nav.ts).
  const fresh = navItems.flatMap((e) => (e.kind === 'link' ? [e] : e.links)).filter((l) => isNew(l)).map((l) => l.href);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-screen-2xl items-center px-4 md:px-6">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <Image
            src="/Full Logo (2).png"
            alt="HybridX Logo"
            width={110}
            height={62}
            // The file is 1400 x 785; left to its own height it filled the 64px header and sat on its border.
            className="h-12 w-auto dark:filter dark:invert"
            priority
          />
        </Link>
        <nav aria-label="Primary" className="hidden md:flex items-center space-x-1 lg:space-x-2 text-sm font-medium">
          {navItems.map((item) =>
            item.kind === 'group' ? (
              <DropdownMenu key={item.label}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className={triggerClass}>
                    {item.label} <ChevronDown className="ml-1 h-4 w-4" aria-hidden="true" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-background border-border/60">
                  {item.links.map((link) => (
                    <DropdownMenuItem
                      key={link.href}
                      asChild
                      className="hover:bg-accent focus:bg-accent hover:text-accent-foreground focus:text-accent-foreground"
                    >
                      <Link href={link.href} className="font-body text-foreground/90 flex items-center">
                        {link.label}
                        {fresh.includes(link.href) && (
                          <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase text-accent-foreground">New</span>
                        )}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                key={item.label}
                variant="ghost"
                asChild
                className="transition-colors hover:bg-accent focus:bg-accent text-foreground/80 hover:text-accent-foreground focus:text-accent-foreground font-body px-2 lg:px-3 py-2 text-sm"
              >
                <TrackedLink
                  href={item.href}
                  event={item.href === '/app' ? 'cta_app_click' : undefined}
                  eventParams={{ location: 'header_nav', label: item.label }}
                >
                  {item.label}
                </TrackedLink>
              </Button>
            ),
          )}
        </nav>
        <div className="flex flex-1 items-center justify-end space-x-2">
          <ThemeToggleButton />
          {/* A member's way back in. The app is a separate site, so this is a plain link:
              a sign-in credits no page, and carries no src. */}
          <Button
            variant="ghost"
            asChild
            className="hidden md:inline-flex text-foreground/80 hover:bg-accent hover:text-accent-foreground font-body"
          >
            <a href={APP_LOGIN_URL}>Log In</a>
          </Button>
          <Button className="hidden md:inline-flex bg-accent text-accent-foreground hover:bg-accent/90 font-headline" asChild>
            <TrackedLink
              href={APP_SIGNUP_URL}
              event="cta_app_click"
              eventParams={{ location: 'header_signup' }}
            >
              Start Free Trial <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </TrackedLink>
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden text-primary">
                <Menu className="h-6 w-6" />
                <span className="sr-only">Toggle Menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[88vw] max-w-[380px] bg-background p-5 border-l-border/60 overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <Link href="/" className="flex items-center space-x-2">
                  <Image
                    src="/Full Logo (2).png"
                    alt="HybridX Logo"
                    width={110}
                    height={62}
                    className="h-12 w-auto dark:filter dark:invert"
                  />
                </Link>
              </div>
              <SheetTitle className="sr-only">Mobile Navigation</SheetTitle>
              <MobileNav items={navItems} fresh={fresh} />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
