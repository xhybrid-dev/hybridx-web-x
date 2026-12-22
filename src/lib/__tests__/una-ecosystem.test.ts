import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_NODES, connections, DAY, LINKS, NODES, SESSION_APPS } from '@/lib/una-ecosystem';
import { RECORDERS } from '@/lib/una-family';

const ROOT = path.resolve(__dirname, '../../..');

describe('the map on /una', () => {
  it('puts every app in exactly one group', () => {
    expect([...ALL_NODES].sort()).toEqual(Object.keys(NODES).sort());
    expect([...SESSION_APPS].sort()).toEqual(RECORDERS.map((r) => r.slug).sort());
  });

  it('gives every app a page of its own and an icon that exists', () => {
    for (const n of Object.values(NODES)) {
      expect(existsSync(path.join(ROOT, 'src/app', n.href, 'page.tsx')), n.href).toBe(true);
      expect(existsSync(path.join(ROOT, 'public', n.icon)), n.icon).toBe(true);
    }
    for (const d of DAY) expect(existsSync(path.join(ROOT, 'public', d.screen)), d.screen).toBe(true);
  });

  it('connects every app, and never an app to itself', () => {
    for (const l of LINKS) expect(l.from.filter((id) => l.to.includes(id))).toEqual([]);
    for (const id of ALL_NODES) {
      const { sends, gets } = connections(id);
      expect(sends.length + gets.length, id).toBeGreaterThan(0);
    }
  });

  it('sends every session to X Streak, and VO2max running only from X Trail and X Training to X Run', () => {
    for (const id of SESSION_APPS) expect(connections(id).sends.some((c) => c.apps.includes('streak'))).toBe(true);
    expect(connections('run').gets.find((c) => /VO2max/.test(c.what))?.apps).toEqual(['training', 'trail']);
    expect(connections('clock').sends).toEqual([]);
  });
});
