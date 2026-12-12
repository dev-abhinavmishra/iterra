import type { ViewKey } from '../components/TopTabs';

export function Onboarding({ goView, onAddProblem }: { goView: (v: ViewKey) => void; onAddProblem: () => void }) {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-8 px-5 py-8 lg:grid-cols-2 lg:gap-14 lg:py-16">
      <section>
        <div className="kicker">Proof · Problem practice</div>
        <h2 className="serif mt-4 text-[clamp(36px,4vw,56px)] leading-[1.04] tracking-[-.04em]">
          Solve it first.<br /><em className="text-[var(--color-blueprint)]">Check each step.</em>
        </h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[var(--color-ink-soft)]">
          Write a question or bring in a worksheet. Try it with the solution hidden, then compare your work and flag mistakes for review.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="btn btn--blueprint" onClick={onAddProblem}>Add your first problem</button>
          <button className="btn btn--ghost" onClick={() => goView('import')}>Import a worksheet</button>
        </div>
      </section>
      <section className="pad overflow-hidden" aria-label="Example problem">
        <img src="/atlas/valley-2.png" width="480" height="220" alt="" className="block w-full" />
        <div className="p-6 sm:p-8">
          <div className="kicker">Example · Algebra</div>
          <h3 className="serif mt-4 text-2xl">Find both roots</h3>
          <p className="serif my-5 text-center text-3xl italic">x² − 5x + 6 = 0</p>
          <details className="border-t border-[var(--color-rule)] py-3 text-sm">
            <summary className="cursor-pointer font-medium">Hint</summary>
            <p className="mt-2">Look for two numbers that multiply to 6 and add up to −5.</p>
          </details>
          <details className="border-t border-[var(--color-rule)] pt-3 text-sm">
            <summary className="cursor-pointer font-medium">Worked solution</summary>
            <p className="mt-2">Factor the left side into (x − 2)(x − 3). The product is zero when either factor is zero, so x = 2 or x = 3.</p>
          </details>
        </div>
      </section>
    </div>
  );
}
