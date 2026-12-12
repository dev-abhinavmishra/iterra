// ── Onboarding — patching the first channel ──────────────────────────────────
// Not a tour: patch one routine in and the sequencer starts running.

import { useRegister } from '../store';
import { RoutineForm } from '../components/RoutineForm';
import { Pad } from '../components/Pad';

export function Onboarding({ onDone }: { onDone: () => void }) {
  const routines = useRegister((s) => s.routines);
  const count = Object.keys(routines).length;

  return (
    <div className="grid items-start gap-5 md:grid-cols-[1fr_2.3fr]">
      <div className="pt-2">
        <div className="kicker">Weekly target</div>
        <h2 className="serif my-3 text-2xl leading-tight">What will you repeat?</h2>
        <p className="text-sm leading-relaxed text-ink-soft">
          Try reviewing cards three days a week. On a busy day, a single card could be your minimum.
        </p>
        <div className="mt-5 flex gap-1.5" aria-label="Example week with three completed days">
          {Array.from({ length: 7 }, (_, i) => <Pad key={i} state={i < 5 && i % 2 === 0 ? 'full' : 'exception'} size={18} />)}
        </div>
      </div>
      <div className="panel panel--in p-5">
        <div className="kicker mb-3">{count === 0 ? 'New routine' : `Channel ${count + 1}`}</div>
        <RoutineForm submitLabel={count === 0 ? 'Save routine' : 'Save another'} onDone={onDone} autofocusName />
      </div>

      {count > 0 && (
        <button className="btn btn--primary mx-auto mt-5 block !px-8 !py-2.5" onClick={onDone}>
          View my week
        </button>
      )}
    </div>
  );
}
