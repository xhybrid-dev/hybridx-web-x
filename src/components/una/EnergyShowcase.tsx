'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ENERGY_PICKS } from '@/lib/x-energy';
import { WATCH_RENDERS } from '@/lib/una-family';
import styles from './EnergyShowcase.module.css';

/** X Energy on /una: four of its screens. Every description stays on the page; choosing one changes the watch. */
export default function EnergyShowcase() {
  const [index, setIndex] = useState(0);
  const current = ENERGY_PICKS[index];

  return (
    <div className={styles.showcase}>
      <div className={styles.watch}>
        <Image
          src={current.file}
          alt={`X Energy on UNA Watch, ${current.title} screen`}
          width={480}
          height={480}
          unoptimized
          loading="lazy"
          className={styles.screen}
        />
        <Image src={WATCH_RENDERS.black} alt="" fill sizes="270px" className={styles.render} />
      </div>

      <div className={styles.list} role="group" aria-label="X Energy screens">
        {ENERGY_PICKS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={styles.item}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            <strong>{s.title}</strong>
            <span>{s.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
