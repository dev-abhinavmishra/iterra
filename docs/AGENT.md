# The agent — Ask iterra acts on the terrain

`/api/chat` answers questions. `/api/agent` (`api/agent.ts`, mirrored to
`apps/margin/api/` for the dev server — keep them identical) answers AND
proposes actions. The model replies with one JSON object:

```json
{ "message": "…markdown reply…", "actions": [ { "kind": "send" | "open", … } ], "suggestions": ["…", "…"] }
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
  (the catalogue in ADAPTER.md, plus syllabus's `commitment.file` and
  `course.file`). The
  shell's `send.delivered` listener navigates to the handler's `url`
  unless the handler declined (`navigate:false` / `url:null`) or the send
  queued for a cold app.
- `open` — `{url}` must be an internal route: `/apps/<place>/…` or a `#/…`
  hash route. The shell router (`onGo`) navigates.

## Report-back

When a turn's actions actually execute, the client makes one follow-up
`/api/agent` call (`[report-back]` user turn) carrying the receipts —
status + handler detail per action — so the model writes an outcome
report ("landed / failed and why / still awaiting approval") instead of
only having promised the work. Depth-1 by construction: corrective
sends the report proposes run through the same gates, but no third
model call chains off them. An all-awaiting batch skips the call —
nothing ran yet, so there is nothing new to report.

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
live commons, courses/terms with canonical keys, a computed `## Attention`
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

## Additive by construction

Nothing here is required to use the app: every action is a normal intake
send or a navigation, the same paths the palette's "send to" already uses.
With no provider configured the chat simply errors; the terrain is
unchanged.
