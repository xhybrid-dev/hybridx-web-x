// src/ai/models.ts
//
// Which Gemini models the site uses, in a file with no imports, so a page can
// name them without loading Genkit. src/ai/genkit.ts re-exports both.

/**
 * The default Gemini model behind ai.generate: the treadmill generator and the
 * guide writer (drafts, fixes, revisions, link suggestions). Cheap and fast.
 */
export const WRITER_MODEL = 'googleai/gemini-3.5-flash-lite';

/**
 * The guide reviewer: a stronger thinking model than the writer, so it catches
 * what the writer missed. It replaced Claude Opus on 30 November 2026 (Jon) to
 * cut the cost of each review; it uses the same GEMINI_API_KEY and credits.
 */
export const REVIEWER_MODEL = 'googleai/gemini-4-hydrogen';
