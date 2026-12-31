'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { trackEvent } from '@/lib/analytics';
import { RESET_VERSIONS, parseResetVersion, type ResetVersion } from '@/lib/january-reset';
import { DAYS, EAT_IMAGE, PREVIEW_SIZE, RESET_COPY, WRITE_IMAGE } from './content';
import DaylightBars from './DaylightBars';
import JanuaryResetForm from './JanuaryResetForm';
import ResetWordmark from './ResetWordmark';
import styles from './january-reset.module.css';

/**
 * The January Reset page. Everything on it follows one choice, home or gym:
 * the colours, the week, the previews, the form and the files.
 *
 * The choice is in the address as #home or #gym, so a post can link straight to
 * the gym version. Any other hash (the skip link's #main-content) changes nothing.
 */
export default function JanuaryReset() {
  const [version, setVersion] = useState<ResetVersion>('home');
  const gymRef = useRef<HTMLInputElement>(null);
  const copy = RESET_COPY[version];

  useEffect(() => {
    const followHash = () => {
      const fromHash = parseResetVersion(window.location.hash.slice(1));
      if (fromHash) setVersion(fromHash);
    };
    // Gym may already be chosen: tapped before the page's JavaScript arrived, or
    // restored by the browser on the way back from another page.
    if (gymRef.current?.checked) setVersion('gym');
    else followHash();
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, []);

  function choose(next: ResetVersion) {
    setVersion(next);
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', `${pathname}${search}#${next}`);
    trackEvent('reset_version_select', { version: next });
  }

  const pages = [
    { title: 'Today', text: 'A simple schedule, the day’s advice and a shorter version for busy days.', image: copy.today },
    { title: 'Move', text: copy.move, image: copy.moveImage },
    { title: 'Eat', text: 'One main meal, with amounts for 1, 2, 4 and 6 people and a meat-free swap.', image: EAT_IMAGE },
    { title: 'Write', text: 'A journal prompt. Type into the page or print it and use a pen.', image: WRITE_IMAGE },
  ];

  const questions = [
    { q: 'Can I start late?', a: 'Yes. Turn to today’s date and begin there. If you miss a day, carry on from the next one.' },
    { q: 'How long does it take?', a: copy.howLong },
    {
      q: 'Is it a diet?',
      a: 'No. There are no calorie counts, weigh-ins or banned foods. It includes everyday dinners and weekly shopping lists.',
    },
    {
      q: 'Phone or paper?',
      a: 'The main file is made for phones, tablets and computers, with tabs to tap and boxes to type in. The A4 file prints each day on one double-sided sheet. Choose flip on the short edge.',
    },
    {
      q: 'Is it right for me?',
      a: 'It is written for healthy adults. Speak to your GP first if you have a heart condition, are pregnant or have recently had a baby, are recovering from an injury, or have a long-term condition.',
    },
  ];

  return (
    <div className={styles.theme} data-version={version}>
      <section className={styles.hero}>
        <div className={`${styles.wrap} ${styles.heroGrid}`}>
          <div>
            <ResetWordmark />
            <h1 className={styles.title}>
              January <br />
              Reset
            </h1>
            <p className={styles.sub}>
              A free 31-day plan. Each day has a training session, a dinner that scales from one person to six, some advice and a page
              to write on.
            </p>
            <fieldset className={styles.choice}>
              <legend>Where will you train?</legend>
              <div className={styles.options}>
                {RESET_VERSIONS.map((v) => (
                  <label key={v} className={styles.option}>
                    <input
                      ref={v === 'gym' ? gymRef : undefined}
                      type="radio"
                      name="january-reset-version"
                      value={v}
                      checked={version === v}
                      onChange={() => choose(v)}
                    />
                    <span className={styles.card}>
                      <b>{RESET_COPY[v].choice.title}</b> <span>{RESET_COPY[v].choice.text}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <JanuaryResetForm version={version} />
          </div>
          <div className={styles.shot}>
            {/* Shown from 900 px up; `sizes` keeps a phone from downloading more than a few pixels of it. */}
            <Image src={copy.moveImage.src} alt="" {...PREVIEW_SIZE} loading="eager" sizes="(min-width: 900px) 370px, 1px" />
          </div>
        </div>
        <DaylightBars />
      </section>

      <section className={`${styles.wrap} ${styles.section}`}>
        <h2>A week with the {copy.name}</h2>
        <p className={styles.lead}>{copy.weekIntro}</p>
        <ul className={styles.week}>
          {DAYS.map((day, i) => (
            <li key={day}>
              <b>{day}</b> <span>{copy.week[i]}</span>
            </li>
          ))}
        </ul>
        <p className={styles.fact}>{copy.sessions}</p>
      </section>

      <section className={styles.look}>
        <div className={`${styles.wrap} ${styles.section}`}>
          <h2>Four pages for each day</h2>
          <p className={styles.lead}>These are the real pages for Day 4, which is Monday 4 January.</p>
          {/* Scrolls sideways on a phone, so it takes focus for the arrow keys. */}
          <div className={styles.previews} role="region" aria-label="Pages for Day 4" tabIndex={0}>
            <ul>
              {pages.map(({ title, text, image }) => (
                <li key={title}>
                  <Image src={image.src} alt={image.alt} {...PREVIEW_SIZE} sizes="(max-width: 760px) 76vw, 260px" />
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.together}>
        <div className={`${styles.wrap} ${styles.section}`}>
          <h2>Doing it with someone else?</h2>
          <p>
            Both versions have the same dinners, shopping lists and journal pages. One of you can train at home and the other at the
            gym, and you still cook one meal.
          </p>
        </div>
      </section>

      <section className={`${styles.wrap} ${styles.section}`}>
        <h2>Before you download</h2>
        <div className={styles.faq}>
          {questions.map(({ q, a }) => (
            <div key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
