import { NODES, type NodeId } from '@/lib/una-ecosystem';

/**
 * /una#<app> links (older pages and shared links use them) choose that app on
 * the map. An alias chooses one too; the old section names only mean "go to
 * the map".
 */
const ALIASES: Readonly<Record<string, NodeId>> = {
  'x-training': 'training',
  'x-energy': 'energy',
  'hybrid-clock': 'clock',
  face: 'clock',
};

/** Old section ids, kept as anchors so existing links still land in the right place. */
export const FAMILY_SECTION_IDS = ['ecosystem', 'apps', 'x-training', 'x-energy', 'hybrid-clock', 'face'] as const;

const clean = (hash: string) => hash.replace(/^#/, '').trim().toLowerCase();

export function nodeFromHash(hash: string): NodeId | null {
  const key = clean(hash);
  if (Object.prototype.hasOwnProperty.call(NODES, key)) return key as NodeId;
  if (Object.prototype.hasOwnProperty.call(ALIASES, key)) return ALIASES[key];
  return null;
}

/** True when the hash points at the map, whether or not it names an app. */
export function isFamilyHash(hash: string): boolean {
  const key = clean(hash);
  return key === 'family' || (FAMILY_SECTION_IDS as readonly string[]).includes(key) || nodeFromHash(hash) !== null;
}
