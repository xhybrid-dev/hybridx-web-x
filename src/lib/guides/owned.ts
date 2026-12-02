// src/lib/guides/owned.ts
//
// The searches a hand-built page exists to answer.
//
// The weekly harvest compared a search only with the articles and the queued
// topics. A search the hand-built pages were made for ("12 week hyrox training
// plan pdf", which /free-hyrox-plan answers) therefore looked unanswered
// whenever that page ranked below 20, and became a new article: one that
// restated the page, competed with it in search, and sent its readers back to
// it. Two of the first six live guides were that. Core updates judge a site as
// a whole, and pages made to catch a search and pass the reader on are what
// they push down (see docs/content-engine-plan.md, "December 2026 core update").
//
// Each page in SITE_PAGES lists the searches it owns (`owns`). A search, a
// topic's question or an article's title is owned when it holds every word of
// one of them and nothing else beyond the FILLER people add to any search
// ("free", "pdf", "2027"). So "free 12 week hyrox training plan pdf" is the
// free plan's, while "hyrox training plan for over 50s" is a narrower question
// in its own right, which an article may answer. When two pages own a search,
// the one with the longer phrase wins: the more specific page.
//
// The words here keep "hyrox", "training" and "week", which related.ts drops as
// too common to tell two articles apart: here they are what tells one page's
// search from another's.

import { SITE_PAGES } from './topics';

/** Words that carry no subject. */
const STOP = new Set(
  `a an the and or of for to in on at by with without from into about my your you i im me we our us is are be am was were
  can could should would do does did how what which when why where who whom will it its this that these those than then
  there vs versus`.split(/\s+/),
);

/** Words people add to any search; an owned phrase plus these is still the page's search. */
const FILLER = new Set(
  'free pdf printable download downloadable best guide template uk online complete full sample example simple easy'.split(' '),
);

/** One spelling for words that mean the same thing here. */
const SAME: Record<string, string> = {
  programme: 'program',
  training: 'train',
  trained: 'train',
  running: 'run',
  ran: 'run',
  lifting: 'lift',
  pacing: 'pace',
  paced: 'pace',
  predicting: 'predict',
  prediction: 'predict',
  predictor: 'predict',
  predicted: 'predict',
  calculate: 'calculator',
  calculating: 'calculator',
  calculation: 'calculator',
  calc: 'calculator',
  preparation: 'prepare',
  preparing: 'prepare',
};

function word(raw: string): string {
  let w = raw;
  if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
  return SAME[w] ?? SAME[raw] ?? w;
}

/** A search's subject words, in order and once each: "Free 12-week HYROX training plans" → 12 week hyrox train plan. */
export function searchWords(text: string): string[] {
  const out: string[] = [];
  const cleaned = text.toLowerCase().replace(/[’']/g, '').replace(/\bvo2\s*max\b/g, 'vo2max');
  for (const raw of cleaned.split(/[^a-z0-9]+/)) {
    if (!raw || STOP.has(raw)) continue;
    const w = word(raw);
    if (!STOP.has(w) && !out.includes(w)) out.push(w);
  }
  return out;
}

export const isFiller = (w: string) => FILLER.has(w) || /^20\d\d$/.test(w);

export interface Owner {
  route: string;
  title: string;
  /** The owned search it matched. */
  phrase: string;
}

/** The hand-built page that exists to answer this search, question or title, or null. */
export function ownerOf(text: string): Owner | null {
  const words = new Set(searchWords(text));
  if (!words.size) return null;
  let best: (Owner & { size: number }) | null = null;
  for (const page of SITE_PAGES) {
    for (const phrase of page.owns ?? []) {
      const own = searchWords(phrase);
      if (!own.length || !own.every((w) => words.has(w))) continue;
      if (![...words].every((w) => own.includes(w) || isFiller(w))) continue;
      if (!best || own.length > best.size) best = { route: page.route, title: page.title, phrase, size: own.length };
    }
  }
  return best && { route: best.route, title: best.title, phrase: best.phrase };
}

/** The sentence that says which page a question belongs to. */
export function describeOwner(o: Owner): string {
  return `${o.route} (${o.title}) is the page for "${o.phrase}".`;
}
