
import Image from 'next/image';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import TrackedLink from '@/components/TrackedLink';
import { APP_LOGIN_URL, APP_SIGNUP_URL } from '@/lib/app-links';
import { APP, ATHLETES } from '@/lib/facts';
import {
  Smartphone, Calendar, LineChart, Sparkles, ArrowRight, CheckCircle,
} from 'lucide-react';
import { createMetadata, createFAQSchema } from '@/lib/seo';

import JsonLd from '@/components/JsonLd';
import AppStoreBadge from '@/components/AppStoreBadge';
// Every "Start your free trial" here goes straight to the app's sign-up form.
const APP_URL = APP_SIGNUP_URL;

export const metadata = createMetadata({
  title: { absolute: 'HybridX App: HYROX & Hybrid Training, £5/month' },
  description:
    'Daily workouts, program library, and an AI training coach — built for Hyrox and hybrid athletes. Now on iPhone and the web. Free for 14 days, no card needed.',
  path: '/app',
  keywords: ['hyrox training app', 'hybrid training app', 'hyrox app', 'hyrox coaching app'],
});

const features = [
  {
    icon: Calendar,
    title: 'Structured programs',
    description: 'A full library of periodized Hyrox and hybrid programs — pick one and follow it day by day, no planning required.',
  },
  {
    icon: LineChart,
    title: 'Progress tracking',
    description: 'Log every session and benchmark, and see your trends over time instead of guessing whether the plan is working.',
  },
  {
    icon: Sparkles,
    title: 'Edge Coach',
    description: 'An AI coach built into the app for questions on technique, pacing, and adjusting your plan around how you\'re actually recovering.',
  },
  {
    icon: Smartphone,
    title: 'On iPhone and the web',
    description: 'Download HybridX free from the App Store on your iPhone, or open app.hybridx.club in any browser. One account, the same training on both.',
  },
];

const faqs = [
  {
    question: 'How much does the app cost?',
    answer: 'Nothing for the first 14 days, and we do not ask for a card. After that, membership is £5 a month if you want to carry on. It renews monthly until you cancel. No setup fee, no minimum term after the first month.',
  },
  {
    question: 'How do I cancel?',
    answer: 'Cancel anytime under Subscription inside the app: two clicks, and you are not charged again. You keep access to the end of the month you have paid for, and we email you to confirm. If you cancel within 14 days of subscribing, you can have a full refund instead.',
  },
  {
    question: 'What\'s the difference between the free plan and the app?',
    answer: 'The free 12-week PDF plan is a fixed training block you download once. The app gives you a full library of programmes, day-by-day tracking, benchmark logging, and the Edge Coach for ongoing guidance, with the plan lined up to your race date.',
  },
  {
    question: 'Can I try it before I pay?',
    answer: `Yes. There is a ${APP.trialDays}-day free trial with no card needed. When it ends you choose whether to subscribe; you are never charged automatically.`,
  },
  {
    question: 'What devices does it work on?',
    answer: 'iPhone, with the HybridX app from the App Store, and any device with a browser (Android, tablet or desktop) at app.hybridx.club. Your account, plan and logged sessions are the same on both.',
  },
  {
    question: 'Is there an iPhone app?',
    answer: 'Yes. HybridX is a free download on the App Store. Start your free trial here on the website, then sign in on your iPhone with the same account.',
  },
];

const faqSchema = createFAQSchema(faqs);

// The iPhone app as Google reads it. No price here: the download is free and
// the membership is bought on the website, never in the app.
const iosAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'MobileApplication',
  name: 'HybridX Club',
  operatingSystem: 'iOS',
  applicationCategory: 'HealthApplication',
  installUrl: APP.appStoreUrl,
  sameAs: APP.appStoreUrl,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'GBP' },
};

export default function AppLandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <JsonLd data={faqSchema} />
      <JsonLd data={iosAppSchema} />
      <Header />
      <main id="main-content" tabIndex={-1}>
        {/* Hero */}
        <section className="relative bg-background py-16 md:py-24 overflow-hidden">
          <div className="container mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="text-center lg:text-left">
                <div className="inline-flex items-center gap-2 bg-accent/15 border border-accent/40 rounded-full px-4 py-1.5 mb-6 text-sm font-headline font-semibold text-foreground">
                  14-day free trial
                </div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-headline font-extrabold text-primary mb-4 leading-tight">
                  Your Hyrox Coach, <span className="text-accent-ink">In Your Pocket.</span>
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground font-body max-w-xl mx-auto lg:mx-0 mb-8">
                  Structured programs, daily workouts, and an AI coach for the questions a PDF can&apos;t answer. Free for 14 days, no card needed. Then £5/month if you want to carry on.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                  <Button size="lg" asChild className="bg-accent text-accent-foreground hover:bg-accent/90 shadow-lg">
                    <TrackedLink href={APP_URL} event="cta_app_click" eventParams={{ location: 'app_page_hero' }}>
                      Start Your Free Trial <ArrowRight className="ml-2 h-5 w-5" />
                    </TrackedLink>
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <Link href="#pricing">See Pricing</Link>
                  </Button>
                </div>
                <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row lg:items-center lg:justify-start justify-center">
                  <AppStoreBadge location="app_page_hero" height={48} />
                  <p className="font-body text-sm text-muted-foreground text-center sm:text-left">
                    <span className="font-semibold text-foreground">Now on iPhone.</span> Free download;
                    <br className="hidden sm:inline" /> sign in with your HybridX account.
                  </p>
                </div>
                <p className="mt-5 font-body text-sm text-muted-foreground">
                  Already a member?{' '}
                  <a href={APP_LOGIN_URL} className="font-semibold text-foreground underline underline-offset-4 hover:text-accent-ink">
                    Log in
                  </a>
                  . {ATHLETES.wording}.
                </p>
              </div>
              <div className="relative">
                <Image
                  src="/hyrox-app-showcase.png"
                  alt="HybridX app showing training programs and a workout generator on two phones"
                  width={1000}
                  height={670}
                  className="w-full h-auto"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-16 md:py-24 bg-secondary/30">
          <div className="container mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-headline font-bold text-primary mb-3">Everything you need, nothing you don&apos;t</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {features.map((f) => (
                <Card key={f.title} className="p-6">
                  <CardContent className="p-0">
                    <f.icon className="h-8 w-8 text-accent-ink mb-3" />
                    <h3 className="font-headline text-lg font-bold text-primary mb-1">{f.title}</h3>
                    <p className="text-muted-foreground text-sm">{f.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* What is in it: the product facts, not a wish list (src/lib/facts/product.ts) */}
        <section className="py-16 md:py-20 bg-background">
          <div className="container mx-auto px-6 max-w-3xl">
            <h2 className="text-3xl md:text-4xl font-headline font-bold text-primary text-center mb-8">What&apos;s inside</h2>
            <ul className="space-y-3 font-body text-foreground">
              {APP.includes.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-accent-ink" aria-hidden="true" />
                  <span>{item.charAt(0).toUpperCase() + item.slice(1)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-center font-body text-sm text-muted-foreground">
              The programmes are fixed plans you follow day by day. Train in the iPhone app, or in your browser on any other
              device.
            </p>
          </div>
        </section>

        {/* Screenshots */}
        <section className="py-16 md:py-24 bg-background">
          <div className="container mx-auto px-6">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-headline font-bold text-primary mb-3">A look inside</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-2xl mx-auto items-start">
              <Image
                src="/App snapshots/dark-mode.png"
                alt="HybridX app program library"
                width={683}
                height={1350}
                className="w-full h-auto"
              />
              <Image
                src="/App snapshots/pink-mode.png"
                alt="HybridX app workout screen with Edge Coach"
                width={681}
                height={1350}
                className="w-full h-auto"
              />
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-16 md:py-24 bg-secondary/30">
          <div className="container mx-auto px-6">
            <div className="max-w-md mx-auto">
              <Card className="border-2 border-accent shadow-2xl text-center p-8">
                <CardContent className="p-0">
                  <p className="font-headline text-sm uppercase tracking-widest text-accent-ink mb-2">HybridX App</p>
                  <p className="text-5xl font-headline font-extrabold text-primary mb-1">£5<span className="text-lg text-muted-foreground font-body">/month</span></p>
                  <p className="text-muted-foreground font-body mb-6">Free for 14 days, no card needed. After that, subscribe for £5 a month if you want to carry on. The trial never turns into a paid membership by itself. A membership renews monthly until you cancel, which you can do online at any time.</p>
                  <ul className="text-left space-y-2 mb-6 font-body">
                    <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-accent-ink flex-shrink-0" /> Full program library</li>
                    <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-accent-ink flex-shrink-0" /> Daily workout tracking</li>
                    <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-accent-ink flex-shrink-0" /> Edge Coach, built in</li>
                    <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-accent-ink flex-shrink-0" /> Race-date alignment</li>
                    <li className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-accent-ink flex-shrink-0" /> ATHX 2027 plan, men&apos;s and women&apos;s editions</li>
                  </ul>
                  <Button size="lg" asChild className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                    <TrackedLink href={APP_URL} event="cta_app_click" eventParams={{ location: 'app_page_pricing' }}>
                      Start Your Free Trial
                    </TrackedLink>
                  </Button>
                  <p className="mt-4 font-body text-sm text-muted-foreground">
                    Already a member?{' '}
                    <a href={APP_LOGIN_URL} className="font-semibold text-foreground underline underline-offset-4">Log in</a>
                  </p>
                  <div className="mt-6 border-t pt-6 flex flex-col items-center gap-2">
                    <p className="font-body text-sm text-muted-foreground">Then train on your iPhone</p>
                    <AppStoreBadge location="app_page_pricing" height={44} />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Not ready yet: three free ways to carry on, so the page is not a dead end for someone who is not buying today */}
        <section className="py-12 bg-background">
          <div className="container mx-auto px-6 max-w-3xl text-center">
            <h2 className="text-xl md:text-2xl font-headline font-bold text-primary mb-3">Not ready for the app yet?</h2>
            <p className="font-body text-muted-foreground">
              Start with a{' '}
              <Link href="/free-hyrox-plan" className="font-semibold text-foreground underline underline-offset-4 hover:text-accent-ink">free 12-week plan</Link>,
              build a week with the{' '}
              <Link href="/calculators/week-planner" className="font-semibold text-foreground underline underline-offset-4 hover:text-accent-ink">hybrid week planner</Link>
              , or read the{' '}
              <Link href="/books" className="font-semibold text-foreground underline underline-offset-4 hover:text-accent-ink">paperback books</Link>.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 md:py-24 bg-background">
          <div className="container mx-auto px-6 max-w-3xl">
            <h2 className="text-2xl md:text-3xl font-headline font-bold text-primary text-center mb-8">FAQ</h2>
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((item, i) => (
                <AccordionItem value={`faq-${i + 1}`} key={item.question}>
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionContent>{item.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
