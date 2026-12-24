# The agent — Ask iterra acts on the terrain

`/api/chat` answers questions. `/api/agent` (`api/agent.ts`, mirrored to
`apps/margin/api/` for the dev server — keep them identical) answers AND
proposes actions. The model replies with one JSON object:

```json
{ "message": "…markdown reply…", "actions": [ { "kind": "send" | "open" | "lookup", … } ], "suggestions": ["…", "…"] }
```

`suggestions` (optional, ≤4 × 90 chars) are tappable next-step prompts the
client renders as chips under the newest reply — phrased as the student
would type them. History sent back to the model appends each past reply's
action receipts (`[iterra actions: …]`) so the agent remembers what it
already did.

The shell (`shell/src/agent.ts` + `Ask.tsx`) re-validates every action
against the intake catalogue before anything runs — a hallucinated verb
dies at the server gate or the client gate, never inside an app.

## Action kinds

- `send` — `{to, action, entity?, payload?, label?, confirm?}` goes through
  `iterra.send` → the target app's `iterra.adapter({intakes})` handler
  (the catalogue in ADAPTER.md). Every action the client or server catalogue
  accepts must have a handler in the live adapter for its place —
  `shell/src/agent-catalogue.test.ts` pins both halves (the two catalogues
  match, and each verb is registered in its adapter). The
  shell's `send.delivered` listener navigates to the handler's `url`
  unless the handler declined (`navigate:false` / `url:null`) or the send
  queued for a cold app.
- `open` — `{url}` must be an internal route: `/apps/<place>/…` or a `#/…`
  hash route. The shell router (`onGo`) navigates. The prompt tells the
  model to reuse a digest/lookup row's `url` verbatim for a specific record.
- `lookup` — `{query, app?, type?, course?, limit?}` searches the shell's
  FULL canonical store (`lookupEntities` in `shell/src/agent.ts`), which
  matters because the digest caps at 120 newest rows and older notes or
  decks hide from it. Pass keywords, not a sentence — filler words drop,
  every remaining word must match title, type/place, course, topic,
  excerpt, scalar data facts or ids (punctuation drops and simple plurals
  fold, so "photosynthesis notes" finds a note titled "Photosynthesis"),
  and lookup rows carry the same scalar `data` facts as digest
  rows (`entityFacts` in `shell/src/agent.ts`); `app` is restricted to catalogue places,
  `type` to a lowercase slug, `limit` to 1–20 (default 8). Top matches are
  shown as a receipt (`Search “…” → 3 matches: …`) and their rows ride the
  follow-up call so the model answers from real ids/urls. One lookup per
  question: a lookup requested by the follow-up reply is marked skipped.

## Report-back

When a turn's actions actually execute, the client makes one follow-up
`/api/agent` call (`[report-back]` user turn) carrying the receipts —
status + handler detail per action — so the model writes an outcome
report ("landed / failed and why / still awaiting approval") instead of
only having promised the work. Lookup rows ride the same follow-up call,
so a lookup turn ends with an answer built from what it found; if the
follow-up fails after a lookup, the card shows the raw lookup rows instead
of dropping the turn. Depth-1 by construction: corrective sends the report
proposes run through the same gates, but no third model call chains off
them. An all-awaiting batch skips the call — nothing ran yet, so there is
nothing new to report.

## Confirm gate

Actions flagged `confirm: true` by the model — plus a client-side denylist
(`commitment.drop`, `commitment.done`, `block.done`, `task.remove`,
`task.done`, `grade.enter`, `deck.delete`, `timer.control` with `op: 'finish'` or an unknown op) — render as
approve/skip cards and do not
run until the student clicks Run. Everything else executes immediately:
filing, booking, drafting, starting, checking in are additive work the
student asked for, and every intake is idempotent or honest about misses.

## Grounding

The chat context is a digest (`terrainDigest` in Ask.tsx): today's date,
a `## Current view` section (the active place, course context, and the
selected object with its id/url — the shell passes this from the route and
the resolved workspace object when it belongs to the view, so "this",
"here" and "the open deck" have a real referent), live commons,
courses/terms with canonical keys, a computed `## Attention`
section (register routines still open today, overdue commitments,
due-within-7-days, today's slips, missed or
deferred blocks), a `## Grades` rollup (per-course averages from
gradestack sheets + returned commitment scores, needsReview excluded),
a `## Focus` rollup (timer sessions over the last 7 days, per-course
split), then filed work rows that carry scalar `data` facts
(due dates, statuses, grades) plus the local `id` lifecycle payloads want
(`blockId`, `commitmentId`, `routineId`, `taskId`) alongside
`key`/`url`, plus a quoted `excerpt` on note rows — a bounded
plain-text window into the page the model may summarize from (the
prompt tells it to offer an `open` action for anything deeper). The prompt forbids inventing ids,
courses, dates, or records — ambiguity gets a question, not a guess.

## Entry points

- The top-bar **Ask iterra** trigger (portaled into `#iterra-ask-slot`),
  also reachable from the palette command and today's morning brief.
- The shared details panel on every object has **Ask iterra about this**,
  which opens Ask with a prompt naming that object — the same panel every
  app's records appear in, so every tool gets a contextual agent entry
  point without changing its design.
- `iterra.ask(prompt?)` in the hub lets an embedded app open Ask with a
  prompt (docs/WIRING.md). The shell helper behind it is
  `shell/src/ask-bridge.ts`. Daily Board (header) and Timer (set rail) use
  it for "ask iterra to plan/focus" entries, shown only in the integrated
  terrain (typed as `ask?` on `Window.iterra` in `shell/src/hub.ts`). The
  handoff is exactly-once and queues a prompt that arrives while a turn is
  in flight until the turn ends.
- While the chat is open, the input placeholder and the first suggestion
  chip follow the Current view ("About “…”, "Ask about Flashcards…").
  The policy is `resolveAskView` in `shell/src/Ask.tsx`: the open details
  panel wins; otherwise the object must belong to the place (same app),
  the course workspace, or the course picker. A selection made in another
  place, or a stale row, is not treated as the current object, and its
  course does not leak into the course context.
- A failed reply offers **Try again**: the retry removes the failed user
  bubble and error reply first, so the question appears once in the chat
  and once in model history.

## Step trace

Every assistant message keeps a condensed, transparent trace of its work
in a steps dropdown above the reply (`AskStep`, `buildTrace` and the
`StepTrace` dropdown in `shell/src/ask-trace.tsx`; Ask.tsx only runs the
turn and renders the reply):

- **Read your workspace** — record count, the current view when present,
  and the digest size.
- **Asked <provider>** — the model call's duration and what it proposed
  ("proposed 2 actions" / "answered directly"); the follow-up call shows
  as "Sending results back to the AI" → "Asked <provider> again".
- **each action** — one line per receipt (lookup, send, open) with its
  live status, duration, detail and an `open ↗` link. Action rows are
  derived from the message's runs, so the trace can never drift from what
  ran. Actions waiting for approval also keep their Run/Skip card under
  the reply, outside the dropdown.

The dropdown opens by itself while that message's turn or approved action
runs, and folds to `Worked for 6.2s · Gemini · 3 steps` (or `Stopped for…`
when a step failed) when it ends. A click pins it open or shut for that
message; the trace survives a reload with the chat — a turn cut off
mid-flight comes back with its steps marked interrupted and Try again. A
failed AI call stays in the trace ("AI call failed"), and a failed
follow-up call keeps its message with the reason instead of vanishing. The
working bar names the turn or the approved action in flight; the top-center
cursor chip shows a running action.

## Additive by construction

Nothing here is required to use the app: every action is a normal intake
send or a navigation, the same paths the palette's "send to" already uses.
With no provider configured the chat shows a short setup notice with a Try
again button; the terrain is unchanged.

## Shared AI layer

All AI calls go through the serverless `/api/*` functions — one provider
pool, optional BYOK (Settings → Iterra AI), failover, and quota ledger:

- `/api/chat`, `/api/agent` — grounded Q&A and actions
- `/api/action` — summarise/expand/simplify/keypoints/flashcards/quiz/commitment
- `/api/note`, `/api/analyze`, `/api/document`, `/api/transcribe` — Margin's desk
- `/api/grade-sheet` — GradeStack photo answer-sheet reader (vision); the
  browser holds no provider SDK and filled PDFs grade locally without AI

The client layer (`shell/src/ai.ts`) caps each call at 110 s and normalizes
provider/setup failures into student-facing copy. Every tool keeps working
without AI.
