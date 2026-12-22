/* Static DOM skeleton lifted from apps/flashcards/index.html — the
   vanilla cardfile renders into this tree; mountFlashcards() wires it. */
export const FLASHCARDS_MARKUP = `<div class="app">

  <!-- ======= top bar (standalone mode; suppressed in .it-workspace-mode) ======= -->
  <header class="topbar">
    <a class="wordmark" href="#/p/flashcards">
      <span class="card-mark" aria-hidden="true"></span>
      <span class="name">flashcards</span>
      <span class="tag">index cards, filed</span>
    </a>
    <div class="spacer"></div>
    <span class="sysline" id="sysline">saved in your workspace · decks share as links</span>
    <button class="icon-btn" id="shortcuts-btn" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>
    </button>
    <button class="icon-btn" id="theme-btn" title="Switch between light and dark (T)" aria-label="Switch theme">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
    </button>
    <button class="icon-btn" id="motion-btn" title="Motion" aria-label="Motion preference">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7l5 5-5 5M11 7l5 5-5 5"/></svg>
    </button>
  </header>

  <!-- ======= library sidebar ======= -->
  <aside class="sidebar">
    <div class="sidebar-head">
      <h2>Decks</h2>
      <span class="section-label" id="library-count"></span>
      <button class="icon-btn head-clear" id="clear-lib-btn" title="Clear all decks" aria-label="Clear all decks">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m3 0l-.8 12a2 2 0 01-2 1.9H8.8a2 2 0 01-2-1.9L6 7m4 4v6m4-6v6"/></svg>
      </button>
    </div>
    <input class="search-input library-search" id="library-search" placeholder="Filter decks or courses…" aria-label="Filter decks">
    <nav class="deck-list" id="deck-list" aria-label="Your decks"></nav>
    <div class="menu row-menu" id="row-menu" hidden></div>
    <div class="sidebar-foot">
      <button class="btn primary block" id="new-deck-btn">New deck</button>
      <div class="foot-row">
        <button class="btn ghost block" id="import-btn">Import…</button>
        <button class="btn ghost block" id="backup-btn">Export / Backup</button>
      </div>
    </div>
  </aside>

  <!-- ======= main ======= -->
  <main class="main" id="main">

    <!-- empty state (no deck) -->
    <section class="stage" id="empty-stage" hidden>
      <!-- Contextual Workspace Creation Screen (shown when running inside Iterra) -->
      <div class="ws-create-panel" id="ws-create-stage" hidden>
        <div class="ws-create-head">
          <div>
            <span class="ws-kicker">New deck</span>
            <h1 class="ws-title">What do you want to remember?</h1>
            <p class="ws-sub">Type or paste one card per line. Separate the question and answer with a colon.</p>
          </div>
          <span class="ws-course-pill" id="ws-active-course-pill" hidden></span>
        </div>

        <div class="ws-create-body">
          <div class="ws-editor">
          <div class="ws-field-grid">
            <div>
              <label class="field-label" for="ws-deck-title">Deck title</label>
              <input class="field-input" id="ws-deck-title" placeholder="e.g. Week 4 — Cell Signaling" maxlength="140">
            </div>
            <div>
              <label class="field-label" for="ws-deck-course">Course / Topic</label>
              <input class="field-input" id="ws-deck-course" list="ws-course-list" placeholder="e.g. BIO101, MTH" maxlength="60">
              <datalist id="ws-course-list"></datalist>
            </div>
          </div>

          <div class="ws-source-box" hidden id="ws-source-wrap">
            <label class="field-label" for="ws-source-select">Link a study source (optional)</label>
            <select class="field-input" id="ws-source-select">
              <option value="">Write or paste cards by hand…</option>
            </select>
            <p class="field-hint">Use the source title and course for any blank fields. You’ll still write the cards.</p>
          </div>

          <div>
            <label class="field-label" for="ws-deck-cards">Cards · <code>question : answer</code></label>
            <textarea class="field-textarea" id="ws-deck-cards" rows="5" placeholder="mitochondria : powerhouse of the cell&#10;ATP synthase : enzyme that synthesizes ATP | inner membrane&#10;glycolysis : breakdown of glucose to pyruvate"></textarea>
            <div class="parse-preview" id="ws-parse-preview" role="status">Type or paste your cards to see the count</div>
          </div>

          </div>
          <aside class="ws-preview">
            <span class="ws-kicker" id="ws-preview-label">Example card</span>
            <button type="button" id="ws-flip" aria-label="Flip preview card" aria-describedby="ws-face ws-content">
              <span id="ws-face">Question</span>
              <strong id="ws-content" aria-live="polite">What powers a cell?</strong>
              <small>Flip card ↻</small>
            </button>
          </aside>
          <div class="ws-create-actions">
            <button type="button" class="btn primary" id="ws-create-btn">Create deck</button>
            <button type="button" class="btn ghost" id="ws-import-file-btn">Import a file (.json, .csv, .txt)…</button>
            <button type="button" class="btn ghost" id="ws-backup-btn">Restore a backup…</button>
          </div>
        </div>
      </div>

      <!-- Standalone introduction (shown only when running outside Iterra) -->
      <div class="empty-state" id="standalone-empty-stage">
        <p class="big">A card file that fits in a link.</p>
        <p class="sub">Type terms and answers, study them six ways, and share a snapshot of the deck as a single URL — no accounts, no server. Everything is kept in this browser.</p>
        <ol class="welcome-steps">
          <li><b>01</b><span>Type or paste cards — <code>term : answer</code>, one per line. Tabs, commas and semicolons work too.</span></li>
          <li><b>02</b><span>Study them six ways — flip through them in <b class="em">Review</b>, practice with adaptive <b class="em">Learn</b>, grade yourself in <b class="em">Recall</b>, take a <b class="em">Quiz</b>, <b class="em">Write</b>, or play <b class="em">Match</b>.</span></li>
          <li><b>03</b><span>Share any deck as a snapshot link, or back the whole library up as a .json from the sidebar.</span></li>
        </ol>
        <div class="empty-grid">
          <button class="empty-card" id="empty-new">
            <span class="t">Start a deck</span>
            <span class="d">Paste or type cards — one per line, like <code>term : answer</code></span>
          </button>
          <button class="empty-card" id="empty-import">
            <span class="t">Import a file</span>
            <span class="d">Bring in a JSON, CSV, or TSV export — or a whole-library backup</span>
          </button>
          <button class="empty-card" id="empty-keys">
            <span class="t">Keyboard-first</span>
            <span class="d">Flip, grade, and navigate without the mouse — see the shortcuts</span>
          </button>
        </div>
      </div>
    </section>

    <!-- deck view -->
    <section id="deck-view" hidden>
      <div class="deck-header">
        <div class="deck-title-block">
          <h1 class="deck-title" id="deck-title">—</h1>
          <div class="deck-meta" id="deck-meta"></div>
          <div class="deck-bridge" id="deck-bridge"></div>
          <div id="fc-source-banner" class="fc-source-banner"></div>
        </div>
        <div class="deck-actions">
          <button class="pill" id="starred-filter" title="Study starred cards only (*)"><i class="dot"></i>Starred only</button>
          <button class="btn small ghost" id="share-btn" title="Copy a static snapshot URL of this deck">Snapshot link</button>
          <div class="menu-wrap">
            <button class="btn small ghost" id="deck-menu-btn" aria-haspopup="true" aria-expanded="false">Deck &amp; Export ▾</button>
            <div class="menu" id="deck-menu" hidden>
              <button id="menu-rename">Rename deck…</button>
              <button id="menu-course">Set course / topic…</button>
              <button id="menu-reverse">Flip all card sides</button>
              <button id="menu-duplicate">Duplicate deck</button>
              <hr>
              <button id="menu-drill">Start 25m focus session…</button>
              <button id="menu-share-text">Copy cards as text</button>
              <button id="menu-export-json">Export file (.json)</button>
              <button id="menu-export-csv">Export file (.csv)</button>
              <button id="menu-print">Print study sheet</button>
              <hr>
              <button class="danger" id="menu-delete">Delete deck…</button>
            </div>
          </div>
        </div>
      </div>

      <nav class="mode-tabs" id="mode-tabs" aria-label="Study modes">
        <button class="mode-tab active" data-mode="review">Review</button>
        <button class="mode-tab" data-mode="adaptive">Learn</button>
        <button class="mode-tab" data-mode="learn">Recall</button>
        <button class="mode-tab" data-mode="quiz">Quiz</button>
        <button class="mode-tab" data-mode="write">Write</button>
        <button class="mode-tab" data-mode="match">Match</button>
        <button class="mode-tab" data-mode="cards">Cards <span class="count" id="cards-tab-count"></span></button>
        <i class="tab-ink" id="tab-ink" aria-hidden="true"></i>
      </nav>

      <div class="stage">

        <!-- REVIEW -->
        <div class="card-stage" id="stage-review">
          <div class="progress-line"><span class="n" id="rev-count">0 / 0</span><div class="track"><i id="rev-progress"></i></div><span id="rev-mastered"></span></div>
          <div class="card-wrap" id="card-wrap" role="button" tabindex="0" aria-label="Flashcard — activate to flip">
            <div class="card-inner" id="card-inner">
              <div class="card-face front">
                <span class="corner-num" id="card-corner"></span>
                <button class="star-corner" id="star-btn" title="Star this card (B)" aria-label="Star card">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"/></svg>
                </button>
                <div class="face-label" id="front-label">Term</div>
                <div class="face-text"><p class="front-text" id="card-front-text"></p></div>
                <div class="flip-hint">click or space — flip</div>
              </div>
              <div class="card-face back">
                <span class="corner-num" id="card-corner-b"></span>
                <div class="face-label" id="back-label">Answer</div>
                <div class="face-text">
                  <p class="back-def" id="card-back-def"></p>
                  <p class="back-ex" id="card-back-ex"></p>
                </div>
                <div class="flip-hint" id="back-hint"></div>
              </div>
            </div>
          </div>
          <p class="stage-empty" id="review-empty" hidden></p>
          <div class="card-controls">
            <button class="nav-arrow" id="prev-btn" title="Previous (←)" aria-label="Previous card">‹</button>
            <button class="pill" id="flip-pill">Flip <span class="kbd">space</span></button>
            <button class="nav-arrow" id="next-btn" title="Next (→)" aria-label="Next card">›</button>
            <button class="pill" id="shuffle-pill" title="Shuffle (S)"><i class="dot"></i>Shuffle</button>
            <button class="pill" id="sides-pill" title="Swap front and back of every card (R)">Term ⇄ Answer</button>
            <button class="pill" id="fs-pill" title="Fullscreen (F)">Fullscreen</button>
          </div>
          <div class="stat-strip" id="review-stats"></div>
        </div>

        <!-- ADAPTIVE LEARN -->
        <div class="card-stage" id="stage-adaptive" hidden>
          <div class="study-intro"><div><span class="study-eyebrow">ACTIVE RECALL</span><h2>Learn at your pace.</h2><p>Answer each card twice, then revisit anything you miss. Your progress stays in this browser.</p></div><button class="btn small ghost" id="adaptive-restart">Start over</button></div>
          <div class="progress-line"><span class="n" id="adaptive-count"></span><div class="track"><i id="adaptive-progress"></i></div><span id="adaptive-phase"></span></div>
          <div id="adaptive-content" aria-live="polite"></div>
        </div>

        <!-- MATCH -->
        <div class="card-stage" id="stage-match" hidden>
          <div class="study-intro"><div><span class="study-eyebrow">QUICK PRACTICE</span><h2>Make the match.</h2><p>Choose a term and its answer. Clear the board to finish.</p></div><button class="btn small ghost" id="match-restart">New round</button></div>
          <div class="match-meta"><span id="match-progress"></span><span id="match-time"></span></div>
          <p id="match-message" role="status"></p><div class="match-grid" id="match-grid"></div>
        </div>

        <!-- LEARN (self-grade recall) -->
        <div class="card-stage" id="stage-learn" hidden>
          <div class="progress-line"><span class="n" id="learn-count"></span><div class="track"><i id="learn-progress"></i></div><span id="learn-round"></span></div>
          <div class="card-wrap" id="learn-wrap" role="button" tabindex="0" aria-label="Flashcard — activate to flip">
            <div class="card-inner">
              <div class="card-face front">
                <span class="corner-num" id="learn-corner"></span>
                <div class="face-label" id="learn-front-label">Recall the answer</div>
                <div class="face-text"><p class="front-text" id="learn-front"></p></div>
                <div class="flip-hint">think of the answer, then flip</div>
              </div>
              <div class="card-face back">
                <span class="corner-num" id="learn-corner-b"></span>
                <div class="face-label" id="learn-back-label">Answer</div>
                <div class="face-text">
                  <p class="back-def" id="learn-back"></p>
                  <p class="back-ex" id="learn-ex"></p>
                </div>
                <div class="flip-hint">grade yourself honestly</div>
              </div>
            </div>
          </div>
          <p class="stage-empty" id="learn-empty" hidden></p>
          <div class="verdict-row">
            <button class="verdict learning" id="verdict-learning">Still learning<span class="vk">L — see it again this round</span></button>
            <button class="verdict known" id="verdict-known">I knew it<span class="vk">K — mark as learned</span></button>
          </div>
          <div class="stat-strip" id="learn-stats"></div>
        </div>

        <!-- QUIZ -->
        <div class="card-stage" id="stage-quiz" hidden>
          <div class="progress-line"><span class="n" id="quiz-count"></span><div class="track"><i id="quiz-progress"></i></div><span id="quiz-score"></span></div>
          <div class="card-wrap" id="quiz-wrap" style="cursor:default;flex:0;min-height:auto;max-height:none;">
            <div class="card-inner" style="position:static;">
              <div class="card-face front" style="position:relative;min-height:150px;">
                <span class="corner-num" id="quiz-corner"></span>
                <div class="face-label" id="quiz-front-label">Which answer matches?</div>
                <div class="face-text"><p class="front-text" id="quiz-front" style="font-size:clamp(22px,3vw,36px);"></p></div>
              </div>
            </div>
          </div>
          <p class="stage-empty" id="quiz-empty" hidden></p>
          <div class="quiz-list" id="quiz-list"></div>
          <div class="quiz-foot"><span id="quiz-msg"></span><button class="btn small" id="quiz-next" hidden>Next ›</button></div>
        </div>

        <!-- WRITE -->
        <div class="card-stage" id="stage-write" hidden>
          <div class="progress-line"><span class="n" id="write-count"></span><div class="track"><i id="write-progress"></i></div><span id="write-score"></span></div>
          <div class="card-wrap" id="write-wrap" style="cursor:default;flex:0;min-height:auto;max-height:none;">
            <div class="card-inner" style="position:static;">
              <div class="card-face front" style="position:relative;min-height:150px;">
                <span class="corner-num" id="write-corner"></span>
                <div class="face-label" id="write-front-label">Write the answer</div>
                <div class="face-text"><p class="front-text" id="write-front" style="font-size:clamp(22px,3vw,36px);"></p></div>
              </div>
            </div>
          </div>
          <p class="stage-empty" id="write-empty" hidden></p>
          <form class="write-form" id="write-form">
            <div class="write-input-wrap">
              <input class="write-input" id="write-input" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type the answer…">
            </div>
            <button type="submit" class="btn primary" id="write-check">Check <span class="kbd">⏎</span></button>
          </form>
          <p class="write-feedback" id="write-feedback"></p>
          <div class="card-controls">
            <button class="pill" id="write-skip">Skip card →</button>
            <button class="pill" id="write-reveal">I don’t know</button>
          </div>
        </div>

        <!-- CARDS EDITOR -->
        <div class="editor" id="stage-cards" hidden>
          <div class="editor-toolbar">
            <input class="search-input" id="card-search" placeholder="filter cards…" aria-label="Filter cards">
            <div class="spacer"></div>
            <button class="btn small" id="star-all-view" title="Show only starred rows">Starred</button>
            <button class="btn small ghost" id="reset-progress">Reset progress</button>
          </div>
          <div class="card-table" id="card-table" role="table" aria-label="Cards in this deck"></div>
          <div class="add-card-row">
            <span class="plus">+</span>
            <input id="add-front" placeholder="front / term" aria-label="New card front">
            <input id="add-back" placeholder="back / answer" aria-label="New card back">
            <input id="add-note" placeholder="note (optional)" aria-label="New card note">
            <button class="btn small primary" id="add-card-btn">Add</button>
          </div>
        </div>

      </div>
    </section>
  </main>
</div>

<!-- ======= modals ======= -->

<div class="modal-veil" id="modal-veil" hidden>
  <div class="modal" id="modal-box" role="dialog" aria-modal="true"></div>
</div>

<div class="toast" id="toast" role="status"></div>

<!-- print target -->
<div class="print-sheet" id="print-sheet" aria-hidden="true"></div>`;
