import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  drainPerHour,
  energyAfterSleep,
  ENERGY_CLOCK_SCREEN,
  ENERGY_ICON,
  ENERGY_LEVELS,
  ENERGY_SCREENS,
  EXAMPLE_NIGHT,
  readiness,
} from '@/lib/x-energy';

const ROOT = path.resolve(__dirname, '../../..');
const read = (f: string) => readFileSync(path.join(ROOT, f), 'utf8');

describe('X Energy’s sums match the watch', () => {
  it('gives the readiness the app gave on the night in the screenshots', () => {
    // golden/probe_week.md in the watch repo: 4 December, 4h54, 44.2 bpm, readiness 57, sleep debt.
    const r = readiness(EXAMPLE_NIGHT);
    expect(r).toEqual({ sleep: 61, heart: 77, debt: 11, score: 57 });
    expect(Math.min(r.sleep, r.heart, r.debt)).toBe(r.debt);
  });

  it('drains by the watch’s rates: 2.7 points an hour awake, 12.6 more in zone 3', () => {
    expect(drainPerHour(0)).toBe(2.7);
    expect(drainPerHour(3)).toBe(15.3);
    expect(drainPerHour(5)).toBe(23.7);
  });

  it('restores a share of what is missing, so a longer night always gives more and never passes 100', () => {
    const wakes = [5, 6, 7, 8, 12].map((h) => energyAfterSleep(20, h * 60, 8));
    expect(wakes.slice(0, 4)).toEqual([85, 89, 92, 95]);
    expect(Math.max(...wakes)).toBeLessThanOrEqual(100);
    // More than 15 bpm below resting counts as 15.
    expect(energyAfterSleep(20, 300, 30)).toBe(energyAfterSleep(20, 300, 15));
  });

  it('covers 0 to 100 with five words and no gap', () => {
    expect(ENERGY_LEVELS.map((l) => l.word)).toEqual(['Drained', 'Low', 'Balanced', 'Energised', 'Fully charged']);
    expect(ENERGY_LEVELS[0].from).toBe(0);
    expect(ENERGY_LEVELS[4].to).toBe(100);
    for (let i = 1; i < ENERGY_LEVELS.length; i++) expect(ENERGY_LEVELS[i].from).toBe(ENERGY_LEVELS[i - 1].to + 1);
  });
});

describe('the X Energy pages', () => {
  const page = read('src/app/una/x-energy/page.tsx');
  const una = read('src/app/una/page.tsx');

  it('has every picture on disk', () => {
    for (const f of [...ENERGY_SCREENS.map((s) => s.file), ENERGY_CLOCK_SCREEN, ENERGY_ICON]) {
      expect(existsSync(path.join(ROOT, 'public', f)), f).toBe(true);
    }
  });

  it('is a section of /una, in its header, and links to the detail', () => {
    expect(una).toContain('id="energy"');
    expect(una).toContain('id="x-energy"');
    expect(una).toContain('href={ENERGY_PATH}');
    expect(read('src/components/una/SectionNav.tsx')).toContain("id: 'energy'");
  });

  it('keeps to the store listing: no stress, no rival’s name, no version, and it says it is not medical', () => {
    const copy = page + read('src/lib/x-energy.ts').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(copy).not.toMatch(/body battery|\bstress|\billness|\bv?\d+\.\d+\.\d+\b/i);
    expect(copy).toContain('not a medical device');
    expect(copy).toContain('does not show sleep stages');
  });
});
