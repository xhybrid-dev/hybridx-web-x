// src/lib/guides/engine/models.ts
//
// The model calls the engine makes, behind one interface so the state
// machine can be tested with stand-ins. All go through the site's Genkit setup
// (src/ai/genkit.ts, where both models are chosen), with the coaching bible as
// the system instruction and structured output:
//
//   write   the writer (WRITER_MODEL): a new article, whole.
//   edit    the writer: a fix or a revision, as edits to named blocks only, so
//           a block it does not name cannot change (shape.ts, applyEdits).
//   link    the writer: where links to a new article go in older ones.
//   review  the reviewer (REVIEWER_MODEL), a stronger thinking model than the
//           writer. Lists problems, never rewrites.
//
// Until 30 November 2026 the reviewer was Claude Opus, a different model
// family on purpose; Jon moved it to Gemini to cut the cost of each review.

import { z as gz } from 'genkit';
import { z } from 'zod';
import { ai, REVIEWER_MODEL } from '@/ai/genkit';
import { BIBLE } from '../bible';
import { REVIEWER_SYSTEM } from './prompts';
import type { LinkSuggestion } from '../backlinks';
import type { LooseDraft, LooseEdit } from './shape';

export interface ReviewNote {
  /** 1-based block number; 0 for the whole article. */
  block: number;
  quote: string;
  problem: string;
  severity: 'serious' | 'minor';
}

export type ReviewValue = 'high' | 'adequate' | 'low';

export interface ModelReview {
  verdict: 'publishable' | 'needs-fixes';
  /** How much an athlete who already trains would value it. Absent on reviews from before 1 December 2026. */
  value?: ReviewValue;
  summary: string;
  notes: ReviewNote[];
  model: string;
}

export type ReviewOutcome = ModelReview | { skipped: string };

export interface EngineModels {
  write(prompt: string): Promise<LooseDraft>;
  /** A fix or a revision: only the blocks that change. */
  edit(prompt: string): Promise<LooseEdit>;
  /** Where links to a new article would read naturally in older ones. */
  link(prompt: string): Promise<LinkSuggestion[]>;
  review(prompt: string): Promise<ReviewOutcome>;
  /** False when a review cannot happen, so a draft does not wait a tick for one. */
  canReview?(): boolean;
  /**
   * The smallest possible call to the writer: resolves if it answers at all,
   * throws with the provider's reason if not. Tells "the writer is down" (a bad
   * key, an exhausted quota, a retired model) from "this topic's draft failed",
   * so an outage does not use up the topic queue.
   */
  ping?(): Promise<void>;
}

/* ── Gemini: the writer ─────────────────────────────────────────────────── */

const LooseOptionZ = gz.object({
  steps: gz.array(gz.string()).optional(),
  rpe: gz.string().optional(),
  rest: gz.string().optional(),
});

const LooseBlockZ = gz.object({
  type: gz.enum(['heading', 'paragraph', 'list', 'callout', 'workout', 'table', 'calculator', 'cta', 'faq', 'sources']),
  level: gz.number().optional(),
  text: gz.string().optional(),
  ordered: gz.boolean().optional(),
  items: gz.array(gz.string()).optional(),
  kind: gz.enum(['tip', 'warning']).optional(),
  title: gz.string().optional(),
  goal: gz.string().optional(),
  beginner: LooseOptionZ.optional(),
  racePace: LooseOptionZ.optional(),
  notes: gz.string().optional(),
  caption: gz.string().optional(),
  header: gz.array(gz.string()).optional(),
  rows: gz.array(gz.array(gz.string())).optional(),
  tool: gz.string().optional(),
  variant: gz.string().optional(),
  faq: gz.array(gz.object({ question: gz.string(), answer: gz.string() })).optional(),
  sources: gz.array(gz.object({ title: gz.string(), publisher: gz.string().optional(), url: gz.string().optional() })).optional(),
});

const LooseDraftZ = gz.object({
  title: gz.string(),
  description: gz.string(),
  point: gz.string(),
  blocks: gz.array(LooseBlockZ),
});

const LooseEditZ = gz.object({
  title: gz.string().optional(),
  description: gz.string().optional(),
  point: gz.string().optional(),
  edits: gz.array(
    gz.object({
      action: gz.enum(['replace', 'insert-after', 'delete']),
      block: gz.number().int(),
      content: LooseBlockZ.optional(),
    }),
  ),
});

async function write(prompt: string): Promise<LooseDraft> {
  const { output } = await ai.generate({
    system: BIBLE,
    prompt,
    output: { schema: LooseDraftZ },
    config: { temperature: 0.3 },
  });
  if (!output) throw new Error('The drafting model returned nothing usable');
  return output as LooseDraft;
}

async function edit(prompt: string): Promise<LooseEdit> {
  const { output } = await ai.generate({
    system: BIBLE,
    prompt,
    output: { schema: LooseEditZ },
    config: { temperature: 0.3 },
  });
  if (!output) throw new Error('The drafting model returned no edits');
  return output as LooseEdit;
}

const LinksZ = gz.object({
  links: gz.array(gz.object({ article: gz.string(), paragraph: gz.number(), text: gz.string() })),
});

async function link(prompt: string): Promise<LinkSuggestion[]> {
  const { output } = await ai.generate({
    system: BIBLE,
    prompt,
    output: { schema: LinksZ },
    config: { temperature: 0.2 },
  });
  if (!output) throw new Error('The drafting model returned no link suggestions');
  return output.links;
}

async function ping(): Promise<void> {
  // Reaching Google and being accepted is the test: a bad key, a spent quota or
  // credit (402/429) and a retired model all throw here. The answer's text is
  // not checked, and there is no output cap: the writer is a thinking model,
  // whose thinking tokens count against the cap, so a cap of 16 returned an
  // empty answer from a healthy API and reported an outage that was not one.
  await ai.generate({ prompt: 'Reply with the single word OK.', config: { temperature: 0 } });
}

/* ── Gemini: the reviewer ──────────────────────────────────────────────── */

const ReviewOutZ = gz.object({
  verdict: gz.enum(['publishable', 'needs-fixes']),
  value: gz.enum(['high', 'adequate', 'low']),
  summary: gz.string(),
  notes: gz.array(
    gz.object({
      block: gz.number().int(),
      quote: gz.string(),
      problem: gz.string(),
      severity: gz.enum(['serious', 'minor']),
    }),
  ),
});

const ReviewZ = z.object({
  verdict: z.enum(['publishable', 'needs-fixes']),
  value: z.enum(['high', 'adequate', 'low']).optional(),
  summary: z.string(),
  notes: z
    .array(z.object({ block: z.number().int().min(0), quote: z.string(), problem: z.string(), severity: z.enum(['serious', 'minor']) }))
    .transform((n) => n.slice(0, 10)),
});

/** The reviewer's name as the review email shows it. */
export const REVIEWER_NAME = REVIEWER_MODEL.replace(/^googleai\//, '');

async function review(prompt: string): Promise<ReviewOutcome> {
  // No temperature and no thinking level: the reviewer thinks as much as it
  // judges the draft needs. Its thinking is billed as output.
  const { output } = await ai.generate({
    model: REVIEWER_MODEL,
    system: REVIEWER_SYSTEM + BIBLE,
    prompt,
    output: { schema: ReviewOutZ },
  });
  if (!output) throw new Error('the reviewer returned nothing usable');
  return { ...ReviewZ.parse(output), model: REVIEWER_NAME };
}

/**
 * The smallest possible call to the reviewer, for the engine check: a new
 * model name that Google does not recognise shows here at once, instead of as
 * three failed reviews on the next draft.
 */
export async function pingReviewer(): Promise<void> {
  await ai.generate({ model: REVIEWER_MODEL, prompt: 'Reply with the single word OK.' });
}

export const liveModels: EngineModels = { write, edit, link, review, ping };

