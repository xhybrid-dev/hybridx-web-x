import { describe, expect, it } from 'vitest';
import { contactSpamReason, isDottedGmail, isRandomLetters } from '@/lib/contact-spam';

const ok = { name: 'Sam', email: 'sam@example.com', message: 'Does the plan work for a first Hyrox?' };

describe('contact spam checks', () => {
  it('catches the random-letter strings seen in December 2026', () => {
    expect(isRandomLetters('CHLYwWJlRyaoXjluxv')).toBe(true);
    expect(isRandomLetters('uQeHAIJAVduDQsSbyAvY')).toBe(true);
  });

  it('leaves real names and words alone', () => {
    for (const v of ['Sam', 'McDonald', 'Jon Lee', 'Christopher', 'Anna-Maria Kowalczyk', 'iPhone', 'HYROX', 'Hyroxathlete', 'Mary-Jane O\'Brien-Smythe']) {
      expect(isRandomLetters(v)).toBe(false);
    }
  });

  it('counts dots in a Gmail address, and only Gmail', () => {
    expect(isDottedGmail('a.le.xs.hawha.nd.y@gmail.com')).toBe(true);
    expect(isDottedGmail('first.last@gmail.com')).toBe(false);
    expect(isDottedGmail('a.b.c.d.e@company.co.uk')).toBe(false);
  });

  it('names the reason, and passes ordinary messages', () => {
    expect(contactSpamReason(ok)).toBeNull();
    expect(contactSpamReason({ ...ok, website: 'x' })).toBe('honeypot');
    expect(contactSpamReason({ ...ok, elapsedMs: 900 })).toBe('too-fast');
    expect(contactSpamReason({ ...ok, elapsedMs: 30_000 })).toBeNull();
    expect(contactSpamReason({ ...ok, elapsedMs: undefined })).toBeNull();
    expect(contactSpamReason({ ...ok, message: 'see http://a.example http://b.example https://c.example' })).toBe('links');
  });

  it('a dotted Gmail alone is not enough: a real sentence still gets through', () => {
    expect(contactSpamReason({ ...ok, email: 'a.b.c.d.e@gmail.com' })).toBeNull();
  });
});
