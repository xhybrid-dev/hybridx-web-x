import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { APP, appPriceLabel } from '@/lib/facts';
import { SHOP_SUPPORT_EMAIL as CONTACT_EMAIL } from '@/lib/shop/config';

/*
 * DRAFT for Jon's review, and for a solicitor's before it is relied on.
 *
 * Terms for the HybridX app (app.hybridx.club and the iPhone app): the
 * account, the free trial, the paid membership, cancelling, the AI coach and
 * the athlete's own content. Written from what the app does (src/lib/trial.ts,
 * the Stripe checkout, /subscription, /api/account/*) with the Consumer Rights
 * Act 2015, the Consumer Contracts Regulations 2013 and the DMCC Act 2024
 * subscription regime in mind. The app links here at sign-up, beside
 * Subscribe, on Stripe Checkout and in every membership email
 * (hybridx-app src/lib/legal.ts TERMS_URL), so the URL must not change.
 *
 * Price and trial length come from src/lib/facts; facts.test.ts holds the site
 * to them. Edit this page, bump '/app-terms' in src/lib/page-dates.ts and the
 * date below in the same commit.
 */

export const metadata: Metadata = {
  title: 'HybridX app terms',
  description:
    'The terms for the HybridX training app: your account, the free trial, the monthly membership and how to cancel, the AI coach, and your training data.',
  alternates: { canonical: 'https://hybridx.club/app-terms' },
};

const h2 = 'mb-2 mt-8 font-headline text-xl font-bold text-foreground';
const link = 'underline underline-offset-4';
const appHost = new URL(APP.url).host;
const price = appPriceLabel('words');
/** "£5": one month, which is the least a member can pay. */
const firstPayment = price.replace(/ a \w+$/, '');

export default function AppTermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Header />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-3xl flex-grow px-4 py-12 sm:px-6 md:py-16">
        <h1 className="font-headline text-3xl font-bold">HybridX app terms</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: 31 December 2026</p>

        <div className="space-y-4 text-muted-foreground">
          <h2 id="about" className={h2}>
            1. About these terms
          </h2>
          <p>
            These terms are the agreement between you and HybridX Hub, run by Jon Lee (&quot;we&quot;, &quot;us&quot;), for the
            HybridX training app at {appHost} and in the iPhone app (the &quot;app&quot;). You accept them when you create an
            account. Contact:{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {CONTACT_EMAIL}
            </a>
            . How we use your personal information is in our{' '}
            <Link href="/privacy-policy#app" className={link}>
              privacy policy
            </Link>
            . Our{' '}
            <Link href="/terms" className={link}>
              website terms
            </Link>{' '}
            cover hybridx.club itself.
          </p>

          {/* The full pre-contract information, all together, where the app's
              "Read the full terms" link lands (hybridx-app
              src/lib/membership-terms.ts, FULL_TERMS_URL). Keep the id, and
              keep it in step with that file and the confirmation email. The
              law also asks for a business address here: see TRADER there. */}
          <section id="before-you-subscribe" className="scroll-mt-24 rounded-lg border bg-card p-5">
            <h2 className="mb-2 font-headline text-xl font-bold text-foreground">Before you subscribe</h2>
            <p>Everything about a paid membership in one place. The sections below say more.</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong>What you get:</strong> full access to the HybridX training app while your membership is active,
                starting as soon as you subscribe.
              </li>
              <li>
                <strong>Price:</strong> {price}, by card through Stripe. You pay when you subscribe, then on the same date
                each month. There are no other charges.
              </li>
              <li>
                <strong>It renews automatically</strong> every month, and you keep paying, until you cancel.
              </li>
              <li>
                <strong>Minimum total:</strong> {firstPayment}. There is no minimum term after the first month.
              </li>
              <li>
                <strong>Price changes:</strong> we can change the price, but only after emailing you at least 30 days before.
                You can cancel before it applies.
              </li>
              <li>
                <strong>Cancelling:</strong> any time in the app under Subscription, or by email. No notice period: cancel
                before your next payment date and you will not be charged again.
              </li>
              <li>
                <strong>Reminders:</strong> about every six months, by email, 3 to 14 days before a payment.
              </li>
              <li>
                <strong>Changing your mind:</strong> cancel from the day you subscribe until the end of the 14th day after it
                for a full refund, in the app under Subscription or by email. Your membership ends straight away and we refund
                you within 14 days, to the card you paid with.
              </li>
              <li>
                <strong>What you need:</strong> an up-to-date web browser or an iPhone, and an internet connection.
              </li>
              <li>
                <strong>Your legal rights:</strong> under the Consumer Rights Act 2015 the app must be as described, fit for
                purpose and of satisfactory quality, and our service provided with reasonable care and skill. If not, you may
                be entitled to a repair, a replacement or some money back.
              </li>
              <li>
                <strong>Help and complaints:</strong> email{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
                  {CONTACT_EMAIL}
                </a>
                . Tell us what went wrong and we will try to put it right.
              </li>
              <li>
                <strong>Who we are:</strong> HybridX Hub, run by Jon Lee.
              </li>
            </ul>
          </section>

          <h2 id="account" className={h2}>
            2. Your account
          </h2>
          <p>
            You must be 18 or over to create an account. It is for you alone: keep your password to yourself and tell us if
            you think someone else has used it. Please give accurate details, and keep your email address current, because
            we send important messages about your account and membership there.
          </p>

          <h2 id="trial" className={h2}>
            3. The free trial
          </h2>
          <p>
            A new account gets {APP.trialDays} days of full access, free. We do not ask for card details, and the trial
            never turns into a paid membership by itself: when it ends, you choose whether to become a member. Without a
            membership you can still sign in, see your training history and manage or delete your account.
          </p>

          <h2 id="membership" className={h2}>
            4. Membership and payment
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Membership costs {appPriceLabel('words')} and gives full access to the app while it is active. The price and
              what it includes are shown before you pay.
            </li>
            <li>
              <strong>It renews automatically.</strong> You pay when you subscribe and then on the same date each month, by
              card through our payment provider Stripe, until you cancel. We email you to confirm your membership. About every
              six months we also email you a reminder, 3 to 14 days before a payment.
            </li>
            <li>
              If a payment fails, Stripe will try again over the following days and we will tell you. If it still cannot be
              taken, your membership ends and access stops until you subscribe again.
            </li>
            <li>
              The least you can pay in total is {firstPayment}: there is no minimum term after the first month. We can change
              the price, but only after emailing you at least 30 days before the new price applies to you. You can cancel
              before then and pay nothing more.
            </li>
            <li>Memberships cannot be bought inside the iPhone app. One bought on the web works in the iPhone app too.</li>
          </ul>

          <h2 id="cancelling" className={h2}>
            5. Cancelling
          </h2>
          <p>
            You can cancel at any time in the app under Subscription, in a couple of steps, or by emailing us. There is no
            notice period: cancel before your next payment date. Your membership then runs to the end of the month you have
            paid for and is not renewed; you are not charged again, and we email you to confirm. If a payment has failed, it
            ends straight away instead. You can pause payments, and pick up where you left off later. Deleting your account
            (Profile) cancels the membership straight away.
          </p>

          <h2 id="cooling-off" className={h2}>
            6. Your right to change your mind
          </h2>
          <p>
            You can cancel your membership for any reason and get a full refund from the day you subscribe until the end of
            the 14th day after it. Your membership ends straight away and we take nothing off for the days you used. To use
            this right, choose &quot;Cancel now for a full refund&quot; in the app under Subscription, or email{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {CONTACT_EMAIL}
            </a>{' '}
            with your name, your account email address and a sentence saying you are cancelling. Deleting your account in those
            14 days gets you the refund too. We refund within 14 days of hearing from you, to the card you paid with.
          </p>

          <h2 id="coach" className={h2}>
            7. Training, the AI coach and your health
          </h2>
          <p>
            The plans, the Edge Coach and the app&apos;s suggestions are general training guidance, not medical advice.
            Check with a doctor before starting a new training programme, especially if you have a medical condition, an
            injury or are pregnant, and stop and get help if something hurts or feels wrong. The Edge Coach&apos;s replies
            are written by an AI model and can be wrong: use your judgement, and never use it in place of a professional.
          </p>
          <p>
            The coach only uses what you tell it about injuries, illness and how you feel if you agree to that, and you can
            withdraw that agreement in Profile at any time.
          </p>

          <h2 id="your-content" className={h2}>
            8. Your training data
          </h2>
          <p>
            What you put into the app (your logs, journal, notes and messages) stays yours. You let us store and use it to
            run the app for you. You can download a copy at any time (Profile, &quot;Download my data&quot;) and delete it by
            deleting your account. If you connect Strava or Garmin, their own terms also apply to that connection, and you can
            disconnect it at any time.
          </p>

          <h2 id="our-content" className={h2}>
            9. Our content and fair use
          </h2>
          <p>
            The plans, workouts, articles and software are ours or licensed to us. You may use them for your own training,
            but not copy, resell or share them, scrape the app, try to get round its security or limits, or use it in a way
            that harms the service or other people. We may suspend or close an account that does, and will tell you why.
          </p>

          <h2 id="our-responsibility" className={h2}>
            10. Our responsibility to you
          </h2>
          <p>
            We will provide the app with reasonable care and skill, and you have the rights the law gives consumers for
            digital content and services, including a repair, a replacement or some money back if something is not as
            described. Nothing in these terms limits our liability for death or personal injury caused by our negligence, for
            fraud, or for anything else the law does not allow us to limit. Otherwise we are not responsible for losses that
            were not foreseeable, or for business losses. The app is for personal use.
          </p>
          <p>
            We may change or stop parts of the app to improve it. If we ever close the app altogether, we will give you at
            least 30 days&apos; notice and refund any part of a membership you have paid for and cannot use.
          </p>

          <h2 id="changes" className={h2}>
            11. Changes to these terms
          </h2>
          <p>
            If we change these terms in a way that matters to you, we will tell you by email before the change applies. If
            you do not agree, you can cancel before then.
          </p>

          <h2 id="law" className={h2}>
            12. Complaints and the law
          </h2>
          <p>
            If something goes wrong, email{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
              {CONTACT_EMAIL}
            </a>{' '}
            and we will try to put it right. These terms are governed by the law of England and Wales. You can bring a claim
            in the courts of England and Wales, or, if you live in Scotland or Northern Ireland, in your own courts.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
