'use client';

// The engine working on one article while Jon watches: each request moves it
// one stage on (at most one model call, so no request runs long), and the
// page refreshes between them to show the article as it now stands. Leaving
// the page stops nothing: the hourly run carries on from the same stage.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Circle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Stage, StepResult } from '@/lib/guides/engine/run';

export interface ProgressStep {
  stage: Stage;
  label: string;
}

const WORKING: Partial<Record<Stage, string>> = {
  revise: 'The writer is revising it from your comments…',
  check: 'Running the code checks (and a fix if they fail)…',
  review: 'The reviewer is reading it. This is the slow step: up to a minute or two…',
  fix: 'The writer is addressing the reviewer’s notes…',
};

export default function EngineProgress({
  slug,
  stage: initial,
  steps,
  auto,
  step,
}: {
  slug: string;
  stage: Stage;
  steps: ProgressStep[];
  auto: boolean;
  step: (slug: string) => Promise<StepResult>;
}) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>(initial);
  const [running, setRunning] = useState(auto);
  const [error, setError] = useState<string>();
  const [log, setLog] = useState<string[]>([]);
  const stop = useRef(false);

  const go = useCallback(async () => {
    stop.current = false;
    setRunning(true);
    setError(undefined);
    for (let i = 0; i < 12 && !stop.current; i++) {
      let r: StepResult;
      try {
        r = await step(slug);
      } catch {
        // Most often the platform cut the request off mid-call. The stage was
        // saved before the call, so asking again resumes it.
        setError('That step did not answer in time. Press "Carry on" to try it again; nothing is lost.');
        break;
      }
      if (r.log.length) setLog((l) => [...l, ...r.log]);
      if (r.busy) {
        await new Promise((res) => setTimeout(res, 8000));
        continue;
      }
      if (r.stage) setStage(r.stage);
      router.refresh();
      if (r.error) {
        setError(r.error);
        break;
      }
      if (r.stage === 'done' || r.stage === null || !r.progressed) break;
    }
    setRunning(false);
  }, [router, slug, step]);

  const started = useRef(false);
  useEffect(() => {
    if (auto && !started.current) {
      started.current = true;
      void go();
    }
  }, [auto, go]);

  const at = steps.findIndex((s) => s.stage === stage);
  const finished = stage === 'done' || stage === 'notify';

  return (
    <section aria-live="polite" className="space-y-3 rounded-lg border-2 border-accent p-4 text-sm">
      <h3 className="font-headline font-bold">{finished ? 'Ready for your review' : 'The engine is working on it'}</h3>
      <ol className="space-y-1">
        {steps.map((s, i) => {
          const done = finished || (at >= 0 && i < at);
          const now = !finished && i === at;
          return (
            <li key={`${s.stage}-${i}`} className={`flex items-center gap-2 ${now ? 'font-semibold' : done ? '' : 'text-muted-foreground'}`}>
              {done ? (
                <Check className="h-4 w-4" aria-hidden />
              ) : now && running ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Circle className="h-4 w-4" aria-hidden />
              )}
              {s.label}
              <span className="sr-only">{done ? ' (done)' : now ? ' (now)' : ''}</span>
            </li>
          );
        })}
      </ol>
      {!finished && running && <p>{WORKING[stage] ?? 'Working…'}</p>}
      {log.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="font-semibold">
          {error}
        </p>
      )}
      {finished ? (
        <Button type="button" onClick={() => router.replace(`/admin/guides/${slug}#review`)}>
          Review it now
        </Button>
      ) : running ? (
        <Button type="button" variant="outline" onClick={() => (stop.current = true)}>
          Pause after this step
        </Button>
      ) : (
        <div className="space-y-1">
          <Button type="button" onClick={() => void go()}>
            Carry on now
          </Button>
          <p className="text-muted-foreground">Or leave it: the hourly run carries on from here.</p>
        </div>
      )}
    </section>
  );
}
