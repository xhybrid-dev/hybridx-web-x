// src/lib/guides/engine/shape.ts
//
// What the drafting model returns, and how it becomes an article.
//
// The model is given a deliberately loose shape (one block type with optional
// fields), which structured-output modes handle reliably. Code then builds
// strict typed blocks from it, keeping only the fields each block type has,
// and the article schema decides whether the result may be saved. So the
// model never gets to emit anything the site would render unchecked.
//
// A fix or a revision comes back as edits to named blocks (LooseEdit), not
// the whole article again: applyEdits keeps every block the edits do not name
// exactly as it was, Jon's coach notes included, and the model writes only
// what changes.

import { CTA_IDS, type CtaId } from '../ctas';
import { TOOL_IDS, type ToolId } from '../topics';
import type { Block } from '../types';

export interface LooseOption {
  steps?: string[];
  rpe?: string;
  rest?: string;
}

export interface LooseBlock {
  type: string;
  level?: number;
  text?: string;
  ordered?: boolean;
  items?: string[];
  kind?: string;
  title?: string;
  goal?: string;
  beginner?: LooseOption;
  racePace?: LooseOption;
  notes?: string;
  caption?: string;
  header?: string[];
  rows?: string[][];
  tool?: string;
  variant?: string;
  faq?: { question?: string; answer?: string }[];
  sources?: { title?: string; publisher?: string; url?: string }[];
}

export interface LooseDraft {
  title?: string;
  description?: string;
  point?: string;
  blocks?: LooseBlock[];
}

/** One change to the numbered article the model was shown. */
export interface LooseBlockEdit {
  action: 'replace' | 'insert-after' | 'delete';
  /** 1-based, in the numbering the model was shown; 0 with insert-after puts the block first. */
  block: number;
  content?: LooseBlock;
}

/** A fix or a revision: only what changes. */
export interface LooseEdit {
  title?: string;
  description?: string;
  point?: string;
  edits?: LooseBlockEdit[];
}

export interface DraftContent {
  title: string;
  description: string;
  point: string;
  blocks: Block[];
}

const str = (s: unknown) => (typeof s === 'string' ? s.trim() : '');
const strs = (xs: unknown) => (Array.isArray(xs) ? xs.map(str).filter(Boolean) : []);
const opt = (s: unknown) => str(s) || undefined;
const option = (o: LooseOption | undefined) => ({ steps: strs(o?.steps), rpe: str(o?.rpe), rest: str(o?.rest) });

/**
 * One loose block to a typed block, or null for a block that cannot be one
 * (an unknown type, an unknown tool). Empty required fields are kept empty, so
 * the schema reports them instead of the block silently vanishing.
 */
export function toBlock(b: LooseBlock): Block | null {
  switch (b.type) {
    case 'heading':
      return { type: 'heading', level: b.level === 3 ? 3 : 2, text: str(b.text) };
    case 'paragraph':
      return { type: 'paragraph', text: str(b.text) };
    case 'list':
      return { type: 'list', ordered: b.ordered === true, items: strs(b.items) };
    case 'callout':
      return { type: 'callout', kind: b.kind === 'warning' ? 'warning' : b.kind === 'coach-note' ? 'coach-note' : 'tip', text: str(b.text) };
    case 'workout':
      return {
        type: 'workout',
        title: str(b.title),
        goal: opt(b.goal),
        beginner: option(b.beginner),
        racePace: option(b.racePace),
        notes: opt(b.notes),
      };
    case 'table':
      return { type: 'table', caption: opt(b.caption), header: strs(b.header), rows: (b.rows ?? []).map((r) => (Array.isArray(r) ? r.map(str) : [])) };
    case 'calculator':
      return (TOOL_IDS as readonly string[]).includes(str(b.tool)) ? { type: 'calculator', tool: str(b.tool) as ToolId } : null;
    case 'cta':
      return (CTA_IDS as readonly string[]).includes(str(b.variant)) ? { type: 'cta', variant: str(b.variant) as CtaId } : null;
    case 'faq':
      return { type: 'faq', items: (b.faq ?? []).map((f) => ({ question: str(f.question), answer: str(f.answer) })) };
    case 'sources':
      return { type: 'sources', items: (b.sources ?? []).map((s) => ({ title: str(s.title), publisher: opt(s.publisher), url: opt(s.url) })) };
    default:
      return null;
  }
}

export function toContent(draft: LooseDraft): DraftContent {
  return {
    title: str(draft.title),
    description: str(draft.description),
    point: str(draft.point),
    blocks: (draft.blocks ?? []).map(toBlock).filter((b): b is Block => b !== null),
  };
}

/** Typed blocks back to the loose shape, for asking the model to fix or revise them. */
export function toLoose(content: DraftContent): LooseDraft {
  return {
    title: content.title,
    description: content.description,
    point: content.point,
    blocks: content.blocks.map((b): LooseBlock => {
      switch (b.type) {
        case 'faq':
          return { type: 'faq', faq: b.items };
        case 'sources':
          return { type: 'sources', sources: b.items };
        default:
          return { ...b } as LooseBlock;
      }
    }),
  };
}

/**
 * Applies a fix or a revision to the article. Block numbers refer to the
 * article as the model was shown it, before any edit. A block no edit names
 * is kept as the same object, untouched. Throws on an edit that cannot be
 * applied as meant (a block that does not exist, two edits to one block, a
 * new block that is not a block), so a bad answer is a failed fix, never a
 * quietly different article.
 */
export function applyEdits(content: DraftContent, edit: LooseEdit): DraftContent {
  const n = content.blocks.length;
  const replaced = new Map<number, Block>();
  const deleted = new Set<number>();
  const inserted = new Map<number, Block[]>();

  for (const e of edit.edits ?? []) {
    const at = e.block;
    const isInsert = e.action === 'insert-after';
    if (!Number.isInteger(at) || at < (isInsert ? 0 : 1) || at > n) throw new Error(`an edit names block ${at}, and the article has blocks 1 to ${n}`);
    if (!isInsert && (replaced.has(at) || deleted.has(at))) throw new Error(`two edits name block ${at}`);
    if (e.action === 'delete') {
      deleted.add(at);
      continue;
    }
    const block = e.content ? toBlock(e.content) : null;
    if (!block) throw new Error(`the ${e.action} edit at block ${at} has no usable block (type "${e.content?.type ?? 'none'}")`);
    if (isInsert) inserted.set(at, [...(inserted.get(at) ?? []), block]);
    else replaced.set(at, block);
  }

  const blocks: Block[] = [...(inserted.get(0) ?? [])];
  content.blocks.forEach((b, i) => {
    const number = i + 1;
    if (!deleted.has(number)) blocks.push(replaced.get(number) ?? b);
    blocks.push(...(inserted.get(number) ?? []));
  });
  return {
    title: str(edit.title) || content.title,
    description: str(edit.description) || content.description,
    point: str(edit.point) || content.point,
    blocks,
  };
}
