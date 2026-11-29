import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { PLACE_MAP } from './places';
import './marketing.css';

const groups = [
  { number: '01', title: 'Make a plan', description: 'Turn a full semester into a day you can actually start.', ids: ['boxed', 'syllabus', 'rhythm'] },
  { number: '02', title: 'Make it stick', description: 'Keep your materials close and return to what matters.', ids: ['ink', 'margin', 'flashcards'] },
  { number: '03', title: 'Make progress', description: 'Settle into focused work, practice, and see how you’re doing.', ids: ['timer', 'proof', 'gradestack'] },
];

export function MarketingNav() {
  return (
    <header className="marketing-nav">
      <a className="marketing-nav-brand" href="/marketing" aria-label="Iterra marketing home"><span className="marketing-mark" aria-hidden="true">✳</span> iterra</a>
      <nav className="marketing-nav-links" aria-label="Main navigation">
        <a href="/tools">Tools</a>
        <a href="/guides">Guides</a>
        <a href="/topics">Topics</a>
        <a href="/compare">Compare</a>
        <a className="marketing-nav-cta" href="/#/today">Open workspace <ArrowUpRight size={15} aria-hidden="true" /></a>
      </nav>
    </header>
  );
}

export function MarketingPage({ onGo }: { onGo: (url: string) => void }) {
  const directory = useRef<HTMLElement>(null);
  return (
    <main className="marketing-page" id="marketing-content">
      <section className="marketing-hero" aria-labelledby="marketing-title">
        <div className="marketing-hero-inner">
          <div className="marketing-copy">
            <div className="marketing-eyebrow"><span /> A little more room to think</div>
            <h1 id="marketing-title">Your studies,<br /><em>all together.</em></h1>
            <p>From the first plan to the final review, Iterra gives your courses, notes, and practice a place to work together.</p>
            <div className="marketing-actions">
              <button className="marketing-primary" onClick={() => onGo('#/today')}>Open your workspace <ArrowRight size={17} aria-hidden="true" /></button>
              <button className="marketing-text-link" onClick={() => directory.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}>See what’s inside <ArrowDown size={15} aria-hidden="true" /></button>
            </div>
            <div className="marketing-hero-note"><span>✳</span> A thoughtful space for the work of learning.</div>
          </div>
          <div className="marketing-preview">
            <div className="marketing-preview-label"><span>YOUR STUDY WORKSPACE</span><span>01 / TODAY</span></div>
            <div className="marketing-preview-window"><div className="marketing-window-bar"><span><i /><i /><i /></span><span>ITERRA / TODAY</span><span>✳</span></div><img src="/shots/today.webp" alt="Iterra Today workspace showing a study overview" width="1440" height="900" /></div>
            <div className="marketing-preview-caption"><span>Everything has a place.</span><span>↗</span></div>
          </div>
        </div>
        <div className="marketing-hero-bottom"><span>AN INTEGRATED STUDY WORKSPACE</span><span>PLAN · LEARN · PRACTICE</span></div>
      </section>

      <section className="marketing-intro" aria-labelledby="marketing-intro-title">
        <div className="marketing-section-label">THE IDEA <span> / 01</span></div>
        <div><h2 id="marketing-intro-title">Less scattered.<br /><em>More in your element.</em></h2><p>Studying is more than a to-do list. It’s the plans you make, the ideas you collect, and the things you come back to. Iterra brings those pieces into one calm space, so it’s easier to find your next step.</p></div>
      </section>

      <section className="marketing-catalog" id="marketing-tools" ref={directory} aria-labelledby="marketing-tools-title">
        <div className="marketing-catalog-heading"><div><div className="marketing-section-label">THE TOOLKIT <span> / 02</span></div><h2 id="marketing-tools-title">A place for every<br /><em>part of the process.</em></h2></div><p>Start wherever you are. Each tool has a job to do, and they feel right at home together.</p></div>
        <div className="marketing-groups">
          {groups.map(group => <section key={group.title} className="marketing-group">
            <div className="marketing-group-top"><span>{group.number} /</span><span>✳</span></div>
            <h3>{group.title}</h3><p>{group.description}</p>
            <div className="marketing-tool-list">{group.ids.map(id => { const place = PLACE_MAP[id]; return <a key={id} className="marketing-tool" href={`/tools/${id}`}><span className="marketing-glyph" aria-hidden="true">{place.glyph}</span><span><strong>{place.app}</strong><small>{place.shortDesc}</small></span><ArrowUpRight size={17} aria-hidden="true" /></a>; })}</div>
          </section>)}
        </div>
      </section>

      <section className="marketing-story" aria-labelledby="marketing-story-title">
        <div className="marketing-story-image"><img src="/shots/courses.webp" alt="Courses organized in the Iterra workspace" width="1440" height="900" loading="lazy" /></div>
        <div className="marketing-story-copy"><div className="marketing-section-label">A SPACE THAT CONNECTS <span> / 03</span></div><h2 id="marketing-story-title">Your courses are<br /><em>the common thread.</em></h2><p>Give your work context. Keep the pieces of a course close, and move between planning, studying, and practice without losing sight of the bigger picture.</p><button className="marketing-text-link" onClick={() => onGo('#/courses')}>Explore courses <ArrowUpRight size={16} aria-hidden="true" /></button></div>
      </section>

      <section className="marketing-library" aria-labelledby="marketing-library-title">
        <div className="marketing-library-head">
          <div><div className="marketing-section-label">THE READING ROOM <span> / 04</span></div><h2 id="marketing-library-title">Good work starts with<br /><em>a good question.</em></h2></div>
          <p>Explore practical guides, study methods, and honest comparisons for building a routine that works for you.</p>
        </div>
        <div className="marketing-reading-grid">
          <a className="marketing-reading-feature" href="/guides/plan-a-semester">
            <span className="marketing-reading-label">FEATURED GUIDE <span>01 / 03</span></span>
            <span className="marketing-reading-art" aria-hidden="true"><span>✳</span><i /><i /><i /></span>
            <span className="marketing-reading-category">THE LONG VIEW · PLANNING</span>
            <strong>How to plan a semester that actually holds</strong>
            <span className="marketing-reading-action">Read the guide <ArrowUpRight size={16} /></span>
          </a>
          <div className="marketing-reading-list">
            <a href="/guides/spaced-repetition-explained"><span className="marketing-reading-label">STUDY SKILLS <span>02 / 03</span></span><strong>Spaced repetition, explained without the jargon</strong><span>Make the most of the time you spend reviewing. <ArrowUpRight size={17} /></span></a>
            <a href="/guides/pomodoro-technique-for-deep-study"><span className="marketing-reading-label">FOCUS <span>03 / 03</span></span><strong>The pomodoro technique for deep study</strong><span>Build a little more focus into your day. <ArrowUpRight size={17} /></span></a>
          </div>
          <div className="marketing-reading-index"><span className="marketing-reading-label">EXPLORE THE COLLECTION</span><h3>Find your<br /><em>next read.</em></h3><p>From exam season to note-taking, there’s more to explore.</p><nav aria-label="Explore marketing resources"><a href="/guides">All study guides <ArrowRight size={16} /></a><a href="/topics">Browse by topic <ArrowRight size={16} /></a><a href="/compare">Compare tools <ArrowRight size={16} /></a><a href="/alternatives">Find alternatives <ArrowRight size={16} /></a></nav></div>
        </div>
      </section>

      <footer className="marketing-end"><div className="marketing-end-main"><div><div className="marketing-section-label">READY WHEN YOU ARE</div><h2>Make space for<br /><em>good work.</em></h2></div><button className="marketing-primary" onClick={() => onGo('#/today')}>Open your workspace <ArrowRight size={17} aria-hidden="true" /></button></div><div className="marketing-end-bottom"><div className="marketing-end-brand"><span>✳</span> iterra <small>A place for your studies.</small></div><nav aria-label="Resources"><a href="/tools">Tools</a><a href="/guides">Guides</a><a href="/topics">Topics</a><a href="/compare">Comparisons</a><a href="/alternatives">Alternatives</a><button onClick={() => onGo('#/settings')}>Data &amp; backup</button></nav></div></footer>
    </main>
  );
}
