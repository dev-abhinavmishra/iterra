import { useIterraGlass } from './ui/glass';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, FolderOpen, HardDrive, Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AtlasGlobe } from './mosaic/AtlasGlobe';
import { MosaicScene } from './mosaic/MosaicScene';
import { PLACE_MAP } from './places';
import './landing.css';

const groups: { title: string; ids: string[]; action?: string }[] = [
  { title: 'Plan your day', ids: ['boxed', 'syllabus', 'rhythm'] },
  { title: 'Review a lecture', ids: ['ink', 'margin', 'flashcards'] },
  { title: 'Practice for a test', ids: ['timer', 'proof', 'gradestack'] },
];

/* AI plans — the terrain itself is free forever; tiers only cover Ask
   iterra's usage. Checkout isn't wired yet, so paid CTAs point at the
   pricing post until plans go live. */
const TIERS = [
  {
    name: 'Free',
    price: '$0',
    cadence: 'forever',
    tagline: 'The whole terrain, free.',
    features: [
      'Every tool in the atlas — always free',
      'Ask iterra chat & answers',
      'Agent actions — file, plan, schedule',
      'Daily brief & follow-up suggestions',
    ],
    cta: 'Open workspace',
    href: '#/today',
    featured: false,
  },
  {
    name: 'Iterra+',
    price: '$1.99',
    cadence: '/month',
    tagline: 'iterra works alongside you.',
    features: [
      'Everything in Free',
      'Higher monthly AI allowance',
      'Priority model access',
      'Proactive nudges & morning briefs',
    ],
    cta: 'Coming soon',
    href: '/guides/iterra-pricing-plans',
    featured: true,
  },
  {
    name: 'Iterra Pro',
    price: '$9.99',
    cadence: '/month',
    tagline: 'The full companion.',
    features: [
      'Everything in Iterra+',
      'Highest AI allowance',
      'First access to new agent powers',
      'Support the studio',
    ],
    cta: 'Coming soon',
    href: '/guides/iterra-pricing-plans',
    featured: false,
  },
];

const paths = [
  { label: 'Start a semester', steps: [
    ['syllabus', 'Add your courses and term dates.'],
    ['rhythm', 'Choose study days for each routine.'],
    ['boxed', 'Block time for your first assignment.'],
  ] },
  { label: 'Review a lecture', steps: [
    ['margin', 'Import a handout or find your recording.'],
    ['ink', 'Summarize the key ideas in your own words.'],
    ['flashcards', 'Turn the hard parts into questions.'],
  ] },
  { label: 'Prepare for an exam', steps: [
    ['timer', 'Set a time limit for a practice round.'],
    ['proof', 'Solve a problem before checking the steps.'],
    ['gradestack', 'Score a practice sheet and review mistakes.'],
  ] },
];

export function LandingNav() {
  const lens = useIterraGlass<HTMLSpanElement>('navigation');
  function jump(id: string) {
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    const scroller = target?.closest('main');
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (id === 'atlas-title') scroller?.scrollTo({ top: 0, behavior });
    else target?.scrollIntoView({ block: 'start', behavior });
  }
  return (
    <header className="atlas-nav">
      <button className="atlas-nav-brand" onClick={() => jump('atlas-title')} aria-label="Iterra overview">Iterra</button>
      <nav className="atlas-nav-links it-nav-band" aria-label="Landing navigation">
        <span ref={lens} className="it-nav-optic it-lens" aria-hidden="true" />
        <button onClick={() => jump('atlas-tools')}>Study atlas</button>
        <a href="/guides">Guides</a>
        <a href="#/today">Open workspace <ArrowUpRight size={14} aria-hidden="true" /></a>
      </nav>
    </header>
  );
}

export function LandingPage({ onEnter, onGo }: { onEnter: (id: string) => void; onGo: (url: string) => void }) {
  const controlsLens = useIterraGlass<HTMLDivElement>('atlas');
  const directory = useRef<HTMLHeadingElement>(null);
  const [moving, setMoving] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [path, setPath] = useState<number | null>(null);
  const sections = path === null ? groups : paths[path].steps.map(([id, action], i) => ({
    title: 'Step 0' + (i + 1), ids: [id], action,
  }));
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setMoving(!motion.matches);
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);
  return (
    <div className="atlas-page" data-moving={moving}>
      <section className="atlas-sky" aria-labelledby="atlas-title">
        <div className="atlas-contours" aria-hidden="true" />
        <div className="atlas-stars" aria-hidden="true" />
        <svg className="atlas-constellation" viewBox="0 0 240 110" aria-hidden="true">
          <path d="M6 75 62 33 105 51 162 9 226 39 188 86 105 51" fill="none" stroke="currentColor" strokeOpacity=".34" />
          {[[6,75],[62,33],[105,51],[162,9],[226,39],[188,86]].map(([x,y], i) =>
            <circle key={x} cx={x} cy={y} r={i % 2 ? 2 : 3} fill="currentColor" />)}
        </svg>
        <div className="atlas-hero">
          <div className="atlas-copy">
            <div className="atlas-wordmark"><span className="atlas-emblem" aria-hidden="true"><i /><i /><i /><i /></span> Iterra · Study workspace</div>
            <h1 id="atlas-title" tabIndex={-1}>A world for{' '}<br />your <em>studies.</em></h1>
            <p>See what’s due this week, find your lecture notes or quiz yourself before class.</p>
            <div className="atlas-actions">
              <button className="atlas-enter" onClick={() => onGo('#/today')}>Open Today <ArrowRight size={17} /></button>
              <button className="atlas-explore" onClick={() => {
                directory.current?.focus({ preventScroll: true });
                directory.current?.scrollIntoView({ block: 'start', behavior: moving ? 'smooth' : 'instant' });
              }}>Explore tools <ArrowDown size={15} /></button>
            </div>
          </div>
          <div className="atlas-instrument">
            <div className="atlas-aura" aria-hidden="true" />
            <div className="atlas-dial" aria-hidden="true"><span>N</span><span>E</span><span>S</span><span>W</span></div>
            <div className="atlas-orbit atlas-orbit-back" aria-hidden="true" />
            <AtlasGlobe moving={moving} turn={turn} />
            <div className="atlas-orbit atlas-orbit-front" aria-hidden="true"><i /></div>
            <div className="atlas-flight" aria-hidden="true"><i /></div>
            <div ref={controlsLens} className="atlas-controls it-lens" aria-label="Globe controls" role="group">
              <button aria-label="Rotate globe west" onClick={() => setTurn(a => a - Math.PI / 6)}><ArrowLeft size={15} /></button>
              <button aria-label={moving ? 'Pause animation' : 'Play animation'} onClick={() => setMoving(m => !m)}>{moving ? <Pause size={13} /> : <Play size={13} />}</button>
              <button aria-label="Rotate globe east" onClick={() => setTurn(a => a + Math.PI / 6)}><ArrowRight size={15} /></button>
            </div>
          </div>
        </div>
      </section>
      <section className="atlas-catalog" aria-labelledby="atlas-tools">
        <div className="atlas-catalog-head">
          <h2 ref={directory} id="atlas-tools" tabIndex={-1}>The study atlas</h2>
          <button className="atlas-link" onClick={() => onGo('#/courses')}><FolderOpen size={16} /> Browse courses <ArrowUpRight size={14} /></button>
        </div>
        <div className="atlas-paths" role="group" aria-label="Browse tools by study goal">
          <button aria-pressed={path === null} onClick={() => setPath(null)}>All tools</button>
          {paths.map(({ label }, i) => <button key={label} aria-pressed={path === i}
            onClick={() => setPath(i)}>{label}</button>)}
        </div>
        <div className="atlas-groups" aria-live="polite">
          {sections.map((group, index) => (
            <section key={group.title} className="atlas-group">
              <div className="atlas-terrain"><img src={`/atlas/valley-${index}.png`} alt="" width="480" height="220" loading="lazy" /></div>
              <h3>{group.title}</h3>
              {group.ids.map(id => {
                const place = PLACE_MAP[id];
                return <button key={id} className="atlas-tool" onClick={() => onEnter(id)}>
                  <span className="atlas-glyph" aria-hidden="true">{place.glyph}</span>
                  <span><strong>{place.app}</strong><small>{group.action ?? place.shortDesc}</small></span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>;
              })}
            </section>
          ))}
        </div>
      </section>
      <section className="atlas-pricing" aria-labelledby="atlas-pricing">
        <div className="atlas-pricing-head">
          <h2 id="atlas-pricing" tabIndex={-1}>Iterra is free. <em>Iterra+</em> powers the AI.</h2>
          <p>Every tool in the atlas stays free — always. Plans only cover Ask iterra’s usage: more conversations, more actions, deeper help.</p>
        </div>
        <div className="atlas-tiers">
          {TIERS.map(tier => (
            <article key={tier.name} className={`atlas-tier${tier.featured ? ' is-featured' : ''}`}>
              <span className="atlas-tier-name">{tier.name}{tier.featured && <em> · most popular</em>}</span>
              <span className="atlas-tier-price">{tier.price} <small>{tier.cadence}</small></span>
              <span className="atlas-tier-tag">{tier.tagline}</span>
              <ul>
                {tier.features.map(f => <li key={f}>{f}</li>)}
              </ul>
              {tier.href.startsWith('#') ? (
                <button className="atlas-tier-cta" onClick={() => onGo(tier.href)}>{tier.cta} <ArrowUpRight size={14} aria-hidden="true" /></button>
              ) : (
                <a className="atlas-tier-cta" href={tier.href}>{tier.cta} <ArrowUpRight size={14} aria-hidden="true" /></a>
              )}
            </article>
          ))}
        </div>
        <p className="atlas-pricing-note">Plans are coming soon — the workspace works fully without them today.</p>
      </section>
      <footer className="atlas-end">
        <MosaicScene className="atlas-end-mosaic" />
        <div className="atlas-horizon" aria-hidden="true"><i /></div>
        <div className="atlas-signature">Iterra<span aria-hidden="true">✧</span></div>
        <div className="atlas-end-links"><p><HardDrive size={16} /> Your workspace saves on this device.</p><nav className="atlas-end-nav" aria-label="Resources">
          <a href="/marketing">About Iterra</a>
          <a href="/guides">Study guides</a>
          <a href="/tools">Tools</a>
          <a href="/compare">Comparisons</a>
          <button className="atlas-link" onClick={() => onGo('#/settings')}>Data &amp; backup <ArrowUpRight size={14} /></button>
        </nav></div>
      </footer>
    </div>
  );
}
