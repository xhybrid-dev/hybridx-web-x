// src/lib/contact-spam.ts
//
// Is this contact-form post a bot? Used by /api/talk before anything is stored or emailed.
//
// The spam seen in December 2026 filled every field with random letters
// ("CHLYwWJlRyaoXjluxv", "uQeHAIJAVduDQsSbyAvY"), a Gmail address with dots
// scattered through it, and a real topic from the dropdown, from many addresses,
// so the per-IP limit never tripped. These checks are about the *shape* of the
// text, not its source, and are deliberately conservative: a missed bot costs one
// email, a blocked athlete is a lost customer. Do not add a check that a real
// message in plain English could trip.
//
// The visitor is never told. A bot that gets an error retries and adapts; one that
// gets "sent" moves on.

export type SpamReason = 'honeypot' | 'too-fast' | 'gibberish-name' | 'gibberish-message' | 'dotted-gmail' | 'links';

/** Fewer milliseconds than this between the form appearing and being sent is a script, not a person. */
export const MIN_FILL_MS = 2500;

/**
 * One unbroken run of letters that swaps between lower and upper case again and
 * again. Real words do it at most once or twice ("McDonald", "iPhone"); a random
 * string does it every few characters.
 */
export function isRandomLetters(value: string): boolean {
  const v = value.trim();
  if (v.length < 12 || !/^[A-Za-z]+$/.test(v)) return false;
  let swaps = 0;
  for (let i = 1; i < v.length; i++) {
    const a = v[i - 1];
    const b = v[i];
    if ((a >= 'a' && a <= 'z') !== (b >= 'a' && b <= 'z')) swaps++;
  }
  return swaps >= 5;
}

/** Gmail ignores dots, so spammers use them to make one inbox look like many. People rarely type four. */
export function isDottedGmail(email: string): boolean {
  const [local, domain] = email.toLowerCase().split('@');
  if (!local || (domain !== 'gmail.com' && domain !== 'googlemail.com')) return false;
  return (local.match(/\./g) ?? []).length >= 4;
}

export interface ContactPost {
  name: string;
  email: string;
  message: string;
  /** The hidden field. Empty for every person. */
  website?: string | null;
  /** Milliseconds the form was open, measured by the page. Absent from older pages and from bots. */
  elapsedMs?: number | null;
}

export function contactSpamReason(p: ContactPost): SpamReason | null {
  if (p.website && p.website.trim()) return 'honeypot';
  if (typeof p.elapsedMs === 'number' && p.elapsedMs >= 0 && p.elapsedMs < MIN_FILL_MS) return 'too-fast';
  if (isRandomLetters(p.name)) return 'gibberish-name';
  if (isRandomLetters(p.message)) return 'gibberish-message';
  if (isDottedGmail(p.email) && !/\s/.test(p.message.trim())) return 'dotted-gmail';
  if ((p.message.match(/https?:\/\//gi) ?? []).length >= 3) return 'links';
  return null;
}
