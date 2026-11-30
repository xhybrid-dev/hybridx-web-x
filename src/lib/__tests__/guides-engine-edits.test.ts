import { describe, expect, it } from 'vitest';
import { SAMPLE_GUIDES } from '../guides/fixtures';
import { applyEdits, toLoose, type DraftContent, type LooseBlock } from '../guides/engine/shape';
import { draftPrompt, editContext, fixPrompt, revisePrompt } from '../guides/engine/prompts';
import type { Block } from '../guides/types';

/*
 * A fix or a revision comes back as edits to named blocks, not the whole
 * article: the model writes only what changes, and a block it does not name
 * cannot change. And it is asked with a short context, not the whole brief.
 */

const sample = SAMPLE_GUIDES[0];
const content: DraftContent = { title: sample.title, description: sample.description, point: sample.point, blocks: sample.blocks };
const n = content.blocks.length;
const para = (text: string): LooseBlock => ({ type: 'paragraph', text });

describe('applying edits', () => {
  it('replaces one block and keeps every other block as the very same object', () => {
    const out = applyEdits(content, { edits: [{ action: 'replace', block: 2, content: para('New second block.') }] });
    expect(out.blocks[1]).toEqual({ type: 'paragraph', text: 'New second block.' });
    out.blocks.forEach((b, i) => i !== 1 && expect(b).toBe(content.blocks[i]));
    expect([out.title, out.description, out.point]).toEqual([content.title, content.description, content.point]);
  });

  it('reads every block number as the article was shown, before any edit', () => {
    const out = applyEdits(content, {
      edits: [
        { action: 'delete', block: 1 },
        { action: 'insert-after', block: 0, content: para('First.') },
        { action: 'insert-after', block: n, content: para('Last.') },
        { action: 'replace', block: 3, content: para('Third, replaced.') },
      ],
    });
    expect(out.blocks).toHaveLength(n + 1);
    expect(out.blocks[0]).toEqual({ type: 'paragraph', text: 'First.' });
    expect(out.blocks[1]).toBe(content.blocks[1]);
    expect(out.blocks[2]).toEqual({ type: 'paragraph', text: 'Third, replaced.' });
    expect(out.blocks.at(-1)).toEqual({ type: 'paragraph', text: 'Last.' });
  });

  it('changes the title, description or point only when the edit gives one', () => {
    const out = applyEdits(content, { title: 'A new title', description: '  ', edits: [] });
    expect([out.title, out.description, out.point]).toEqual(['A new title', content.description, content.point]);
    expect(out.blocks).toEqual(content.blocks);
  });

  it("never touches a coach's note it was not told to change", () => {
    const note: Block = { type: 'callout', kind: 'coach-note', text: 'Jon: drive through the heels.' };
    const withNote = { ...content, blocks: [...content.blocks, note] };
    const out = applyEdits(withNote, { edits: [{ action: 'replace', block: 1, content: para('A 3 minute answer.') }] });
    expect(out.blocks.at(-1)).toBe(note);
  });

  it('refuses an edit it cannot apply as meant, rather than guess', () => {
    expect(() => applyEdits(content, { edits: [{ action: 'replace', block: n + 1, content: para('x') }] })).toThrow(/names block/);
    expect(() => applyEdits(content, { edits: [{ action: 'delete', block: 0 }] })).toThrow(/names block 0/);
    expect(() =>
      applyEdits(content, {
        edits: [
          { action: 'replace', block: 2, content: para('x') },
          { action: 'delete', block: 2 },
        ],
      }),
    ).toThrow(/two edits name block 2/);
    expect(() => applyEdits(content, { edits: [{ action: 'replace', block: 2, content: { type: 'calculator', tool: 'no-such-tool' } }] })).toThrow(/no usable block/);
    expect(() => applyEdits(content, { edits: [{ action: 'insert-after', block: 2 }] })).toThrow(/no usable block/);
  });
});

describe('what a fix or a revision is told', () => {
  const topic = { question: 'How do I pace the first run?', pillar: 'hyrox' as const, proof: 'any' };
  const published = [{ ...sample, slug: 'older-guide', title: 'An older guide' }];
  const draft = draftPrompt(topic, published);
  const fix = fixPrompt(editContext(topic, published, { links: false }), content, [{ block: 1, message: 'Open with the answer.' }]);
  const revise = revisePrompt(editContext(topic, published, { links: true }), content, [{ blockIndex: 0, text: 'Shorter.' }]);

  it('leaves out what only a new draft needs', () => {
    for (const prompt of [fix, revise]) {
      expect(prompt).not.toContain('AN EXAMPLE OF THE FORMAT');
      expect(prompt).not.toContain('TOOLS YOU MAY EMBED');
      expect(prompt).not.toContain('CALLS TO ACTION (variant: headline)');
      expect(prompt).not.toContain('PUBLISHED ARTICLES');
      expect(prompt).toContain('QUESTION: How do I pace the first run?');
      expect(prompt).toContain('FACTS.');
      expect(prompt).toContain('"action": "replace"');
      expect(prompt).not.toContain('Return the whole article again');
    }
  });

  it('lists the allowed links for a revision, which Jon may ask to add one to, and not for a fix', () => {
    expect(revise).toContain('ALLOWED LINKS');
    expect(revise).toContain('/guides/older-guide: An older guide');
    expect(fix).not.toContain('ALLOWED LINKS');
    expect(fix).toContain('LINKS: keep the links the article has. Add none.');
  });

  it('is shorter than the brief, even though it carries the article', () => {
    expect(fix.length).toBeLessThan(draft.length);
    expect(fix.length - JSON.stringify(toLoose(content)).length).toBeLessThan(draft.length / 2);
  });
});
