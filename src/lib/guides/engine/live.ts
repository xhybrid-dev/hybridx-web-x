// src/lib/guides/engine/live.ts
//
// The engine wired to the real world: Gemini and Claude for the model calls,
// and the site's mail transport for the review and link emails. Imported only by the hourly
// maintenance job and the admin's server actions (Jon's "now" buttons), so
// tests and pages never load a model SDK through it.

import { sendEmail } from '@/lib/email/service';
import { buildEngineEmail } from '../email';
import { liveModels } from './models';
import type { EngineDeps } from './run';

export const liveDeps: EngineDeps = {
  models: liveModels,
  // An admin notification, not list mail: no unsubscribe header.
  async send(email) {
    const { subject, html, text } = buildEngineEmail(email);
    await sendEmail({ to: email.to, subject, html, text, transactional: true });
  },
  now: () => new Date(),
};
