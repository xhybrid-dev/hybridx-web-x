// The comparison for one core update (src/lib/google/core-updates.ts), as the
// Updates page in the guides admin shows it: the whole site, what to do about
// it, then the pages and the searches that moved. Presentational only: the
// page reads Search Console and passes the report in.

import { MIN_IMPRESSIONS, type Change, type Side, type UpdateReport, type Verdict } from '@/lib/google/core-updates';

export const VERDICT_WORDS: Record<Verdict, string> = {
  'large-drop': 'Large drop: look closer',
  gone: 'Gone from results',
  'small-drop': 'Small drop: leave it',
  up: 'Up',
  new: 'New',
  steady: 'Steady',
  thin: 'Too few impressions to tell',
};

const signed = (n: number) => (n > 0 ? `+${n.toLocaleString('en-GB')}` : n.toLocaleString('en-GB'));
const percent = (before: number, after: number) => (before ? `${after >= before ? '+' : ''}${Math.round(((after - before) / before) * 100)}%` : '–');
const pos = (s?: Side) => (s?.impressions ? s.position.toFixed(1) : '–');
const n = (x: number) => x.toLocaleString('en-GB');
const link = 'underline underline-offset-4';

function ChangeTable({ rows, label, limit }: { rows: Change[]; label: string; limit: number }) {
  const cell = 'px-3 py-2 text-left align-top';
  const shown = rows.filter((r) => r.verdict !== 'thin').slice(0, limit);
  const thin = rows.filter((r) => r.verdict === 'thin').length;
  return (
    <>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-secondary/50">
            <tr>
              <th className={cell}>{label}</th>
              <th className={cell}>What happened</th>
              <th className={cell}>Clicks</th>
              <th className={cell}>Impressions</th>
              <th className={cell}>Position</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((r) => (
              <tr key={r.key}>
                <td className={`${cell} break-all`}>{r.key}</td>
                <td className={cell}>
                  {r.verdict === 'large-drop' || r.verdict === 'gone' ? <strong>{VERDICT_WORDS[r.verdict]}</strong> : VERDICT_WORDS[r.verdict]}
                </td>
                <td className={cell}>
                  {r.before?.clicks ?? 0} → {r.after?.clicks ?? 0} ({signed(r.clicks)})
                </td>
                <td className={cell}>
                  {r.before?.impressions ?? 0} → {r.after?.impressions ?? 0}
                </td>
                <td className={cell}>
                  {pos(r.before)} → {pos(r.after)}
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td className={`${cell} text-muted-foreground`} colSpan={5}>
                  Nothing with enough impressions to compare.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {thin > 0 && (
        <p className="text-xs text-muted-foreground">
          {thin} more with fewer than {MIN_IMPRESSIONS} impressions across both weeks, too few for a position to mean anything.
        </p>
      )}
    </>
  );
}

export default function CoreUpdateReport({ report }: { report: UpdateReport }) {
  const count = (v: Verdict) => report.pages.filter((p) => p.verdict === v).length;
  const serious = count('large-drop') + count('gone');
  const { before, after } = report.site;

  return (
    <>
      <section className="space-y-2">
        <h3 className="font-headline font-bold">The whole site</h3>
        <p className="text-sm">
          {report.before.startDate} to {report.before.endDate} against {report.after.startDate} to {report.after.endDate}:{' '}
          <strong>
            {n(before.clicks)} → {n(after.clicks)} clicks
          </strong>{' '}
          ({percent(before.clicks, after.clicks)}), {n(before.impressions)} → {n(after.impressions)} impressions (
          {percent(before.impressions, after.impressions)}), average position {pos(before)} → {pos(after)}.
        </p>
        <p className="text-sm text-muted-foreground">
          A week holds whatever else happened that week too: a sale, a race weekend, the run-up to Christmas. Read a change against what you know about the
          season.
        </p>
        {serious ? (
          <div className="space-y-1 rounded-md border-2 border-foreground p-3 text-sm">
            <p>
              <strong>
                {count('large-drop')} page(s) dropped a long way and {count('gone')} disappeared.
              </strong>{' '}
              Read those against Google&rsquo;s{' '}
              <a className={link} href="https://developers.google.com/search/docs/fundamentals/creating-helpful-content">
                self-assessment questions
              </a>
              , looking at the site as a whole, not just the page. Improve them for readers; avoid quick fixes such as removing an element because it is said
              to be bad for SEO.
            </p>
            <p>
              If you believe the update got it wrong, send feedback with the Submit Feedback button in Search Console
              {report.update.hashtag ? (
                <>
                  , including <code>{report.update.hashtag}</code>
                </>
              ) : null}
              . Google reads it in aggregate; it does not change one site&rsquo;s ranking (
              <a className={link} href="https://developers.google.com/search/docs/ranking/submit-feedback">
                what to include
              </a>
              ).
            </p>
          </div>
        ) : (
          <p className="text-sm">No page dropped a long way or disappeared. Google advises against changing pages that perform well after a small drop: leave them.</p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="font-headline font-bold">Pages</h3>
        <ChangeTable rows={report.pages} label="Page" limit={40} />
      </section>

      <section className="space-y-2">
        <h3 className="font-headline font-bold">Searches</h3>
        <p className="text-sm text-muted-foreground">
          As typed into Google, shown as text. Searches Search Console keeps anonymous are counted in the pages above but not listed here.
        </p>
        <ChangeTable rows={report.queries} label="Search" limit={25} />
      </section>
    </>
  );
}
