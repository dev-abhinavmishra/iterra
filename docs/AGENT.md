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
  decks hide from it. Every word of the query must match title, subtitle,
  course, topic, excerpt or ids; `app` is restricted to catalogue places,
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
a `## Current view` section (the active place, course context, and the open
object with its id/url — the shell passes this from the route and the
resolved workspace object, so "this", "here" and "the open deck" have a
real referent), live commons, courses/terms with canonical keys, a computed `## Attention`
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
  `shell/src/ask-bridge.ts`.
- While the chat is open, the input placeholder and the first suggestion
  chip follow the Current view ("About “…”, "Ask about Flashcards…").
- A failed reply offers **Try again**: the retry removes the failed user
  bubble and error reply first, so the question appears once in the chat
  and once in model history.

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
