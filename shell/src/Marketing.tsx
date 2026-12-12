import { useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Moon, Sun, Sunset } from 'lucide-react';
import { PLACE_MAP } from './places';
import { MosaicGlobe } from './mosaic/MosaicGlobe';
import { MosaicScene } from './mosaic/MosaicScene';
import './marketing.css';

const day = [
  {
    name: 'Morning', icon: Sun, scene: 0, time: '08:15', title: 'Plan the day',
    heading: 'There’s half an hour', emphasis: 'before class.',
    copy: 'Your lab report is due tomorrow. Use the next 30 minutes to finish the graphs, then set aside time after lunch to review cellular respiration.',
    tools: ['boxed', 'syllabus', 'rhythm'],
  },
  {
    name: 'Afternoon', icon: Sunset, scene: 2, time: '15:30', title: 'Review the lecture',
    heading: 'How much ATP', emphasis: 'does glycolysis yield?',
    copy: 'Your notes say four ATP. The handout says two. Turns out the cell uses two ATP before it makes four. Add a card asking for the net gain.',
    tools: ['ink', 'margin', 'flashcards'],
  },
  {
    name: 'Evening', icon: Moon, scene: 1, time: '19:00', title: 'Test your recall',
    heading: 'Try it again', emphasis: 'without notes.',
    copy: 'Give yourself ten minutes for a practice quiz. If you still mix up the ATP counts, try drawing the whole process from memory tomorrow.',
    tools: ['gradestack', 'proof', 'timer'],
  },
];

const reading = [
  ['plan-a-semester', 'Planning', 'How to plan a semester from your syllabi'],
  ['spaced-repetition-explained', 'Memory', 'When should you review a flashcard again?'],
  ['pomodoro-technique-for-deep-study', 'Focus', 'How to use a Pomodoro timer for studying'],
];

export function MarketingNav() {
  return <header className="mk-nav">
    <a className="mk-brand" href="/" aria-label="Iterra home"><img src="/atlas/globe.webp" width="32" height="32" alt="" />Iterra</a>
    <nav aria-label="Main navigation">
      <a href="/tools">Tools</a><a href="/guides">Guides</a><a href="/topics">Topics</a><a href="/compare">Compare</a>
    </nav>
    <a className="mk-cta" href="/#/today">Open workspace <ArrowUpRight size={16} /></a>
  </header>;
}

export function MarketingPage({ onGo }: { onGo: (url: string) => void }) {
  const [index, setIndex] = useState(0);
  const [tool, setTool] = useState(day[0].tools[0]);
  const [zoom, setZoom] = useState(false);
  const current = day[index];
  const selected = PLACE_MAP[tool];
  function selectPeriod(i: number) {
    setIndex(i);
    setTool(day[i].tools[0]);
  }

  return <main className="marketing-page" id="marketing-content">
    <section className="mk-sky" aria-labelledby="marketing-title">
      {day.map(({scene}) => <img key={scene} src={`/atlas/valley-${scene}.png`} alt=""
        className="mk-land" data-active={scene === current.scene} />)}
      <div className="mk-wrap mk-horizon">
        <div className="mk-copy">
          <div className="mk-label"><i /> Studying with Iterra</div>
          <h1 id="marketing-title">What’s due<br /><em>this week?</em></h1>
          <p>See deadlines for all your classes in Iterra. When it’s time to study, open a course to find your notes and practice questions.</p>
          <div className="mk-actions">
            <button className="mk-cta" onClick={() => onGo('#/today')}>Open workspace <ArrowRight size={17} /></button>
            <a href="#study-day">See an example <ArrowDown size={16} /></a>
          </div>
          <small>Iterra is free and saves your work in this browser. No sign-up needed.</small>
        </div>
        <div className="mk-dial">
          <div className="mk-label" aria-live="polite">{current.time} &nbsp; / &nbsp; {current.title}</div>
          <div role="group" aria-label="Choose a time of day">
            {day.map(({name, icon: Icon}, i) => <button key={name} aria-pressed={index === i}
              onClick={() => selectPeriod(i)}><Icon size={16} />{name}</button>)}
          </div>
        </div>
      </div>
    </section>

    <section id="study-day" className="mk-wrap mk-section" aria-labelledby="day-title">
      <div className="mk-head"><div>
        <div className="mk-label">Biology 201 · A sample study day</div>
        <h2 id="day-title">The exam’s <em>on Friday.</em></h2>
      </div><a href="/tools">Explore all nine tools <ArrowUpRight size={16} /></a></div>
      <div className="mk-timeline" role="group" aria-label="Study day examples">
        {day.map(({title, time}, i) => <button key={time} aria-pressed={index === i} onClick={() => selectPeriod(i)}>
          <span>{time}</span>{title}
        </button>)}
      </div>
      <div className="mk-tour">
        <div>
          <h3>{current.heading} <em>{current.emphasis}</em></h3>
          <p>{current.copy}</p>
          <div role="group" aria-label="Preview a tool" className="mk-tools">
            {current.tools.map(id => <button key={id} onClick={() => setTool(id)} aria-pressed={tool === id}>
              {PLACE_MAP[id].glyph}{PLACE_MAP[id].app}
            </button>)}
          </div>
        </div>
        <figure>
          <button className="mk-shot" aria-label={`Enlarge ${selected.app} preview`} onClick={() => setZoom(true)}>
            <img src={`/shots/${tool}.webp`} alt={`${selected.app} with sample study work`} />
          </button>
          <figcaption aria-live="polite">
            <span className="mk-caption">{selected.tagline}</span>
            <a href={`/tools/${tool}`}>How {selected.app} works <ArrowUpRight size={15} /></a>
            <button onClick={() => onGo('#/p/' + tool)}>Open {selected.app} <ArrowRight size={15} /></button>
          </figcaption>
        </figure>
      </div>
      {zoom && <dialog className="mk-zoom" aria-label={selected.app + ' preview'} ref={el => el?.showModal()}
        onClose={() => setZoom(false)} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <form method="dialog"><button>Close preview ×</button></form>
        <img src={`/shots/${tool}.webp`} alt={selected.app + ' workspace'} />
      </dialog>}
    </section>

    <section className="mk-course">
      <div className="mk-wrap mk-section">
        <div className="mk-orbit" aria-hidden="true"><MosaicGlobe className="mk-globe" /></div>
        <div>
          <div className="mk-label">Courses and library</div>
          <h2>Where did I put<br /><em>that handout?</em></h2>
          <p>Look in Biology 201 for the reading you saved with your lecture notes. Can’t remember which class it was for? Search the library across all your courses.</p>
          <div className="mk-actions">
            <button className="mk-cta" onClick={() => onGo('#/courses')}>Browse courses <ArrowRight size={16} /></button>
            <button onClick={() => onGo('#/library')}>Open library <ArrowUpRight size={16} /></button>
          </div>
        </div>
      </div>
    </section>

    <section className="mk-wrap mk-section" aria-labelledby="reading-title">
      <div className="mk-head"><div><div className="mk-label">Study guides</div>
        <h2 id="reading-title">A few ways to <em>get started</em></h2></div><a href="/guides">All study guides <ArrowUpRight size={16} /></a></div>
      <div className="mk-reading">
        {reading.map(([slug, topic, title], i) => <a key={slug} href={'/guides/' + slug}>
          <img src={`/atlas/valley-${i}.png`} width="480" height="220" loading="lazy" alt="" />
          <div className="mk-label">{topic}<ArrowUpRight size={17} /></div><h3>{title}</h3>
        </a>)}
      </div>
    </section>
    <footer className="mk-foot">
      <MosaicScene className="mk-sea" />
      <div className="mk-wrap">
        <h2>Plan the rest of <em>today.</em></h2>
        <button className="mk-cta" onClick={() => onGo('#/today')}>Open workspace <ArrowRight size={17} /></button>
        <nav aria-label="Resources">
          <a href="/">Iterra home</a><a href="/tools">Tools</a><a href="/guides">Guides</a><a href="/topics">Topics</a>
          <a href="/compare">Comparisons</a><a href="/alternatives">Alternatives</a>
          <button onClick={() => onGo('#/settings')}>Data &amp; backup</button>
        </nav>
      </div>
    </footer>
  </main>;
}
