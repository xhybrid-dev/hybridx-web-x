import { describe, expect, it } from 'vitest';
import { FAMILY_SECTION_IDS, isFamilyHash, nodeFromHash } from '@/components/una/family-hash';
import { APPS } from '@/lib/una-family';

/*
 * /una#<slug> links and the old section ids (#ecosystem, #apps, #x-training,
 * #face, #energy) may be linked from elsewhere. All of them have to keep
 * landing on the map.
 */
describe('/una deep links', () => {
  it('selects every app from its own slug', () => {
    for (const app of APPS) {
      expect(nodeFromHash(`#${app.slug}`)).toBe(app.slug);
      expect(isFamilyHash(`#${app.slug}`)).toBe(true);
    }
  });

  it('maps #x-training to the X Training app', () => {
    expect(nodeFromHash('#x-training')).toBe('training');
    expect(nodeFromHash('#energy')).toBe('energy');
    expect(nodeFromHash('#x-energy')).toBe('energy');
  });

  it('treats the old section ids as the map without picking an app', () => {
    for (const id of FAMILY_SECTION_IDS) expect(isFamilyHash(`#${id}`)).toBe(true);
    expect(nodeFromHash('#ecosystem')).toBeNull();
    expect(nodeFromHash('#apps')).toBeNull();
    expect(isFamilyHash('#family')).toBe(true);
  });

  it('is case-insensitive and ignores anything else, including object prototype names', () => {
    expect(nodeFromHash('#STREAK')).toBe('streak');
    expect(nodeFromHash('#glances')).toBeNull();
    expect(isFamilyHash('#glances')).toBe(false);
    expect(nodeFromHash('#constructor')).toBeNull();
    expect(nodeFromHash('#__proto__')).toBeNull();
    expect(nodeFromHash('')).toBeNull();
  });
});
