---
name: teaching-write-lessons
description: Outline, draft, audit, and cold-review modular technical explainer lessons and video scripts from zero. Use when turning technical research or notes into bite-sized micro-lessons, solo or two-host spoken scripts, or when checking a lesson script for framing stakes, dual-audience clarity, spoken naturalness, dialogue balance, and compliance-theater failures.
---

# Write Lessons

Build modular technical lessons that teach complex ideas from zero for general audiences and practitioners at once, without lecturing, dumbing down, or losing the plot. Creators bring their own voice, cast (solo narrator or two hosts), and subject matter.

## Invariants governing every command

1. **One framing question with concrete stakes before outlining.** State the question and why it matters first. Cut facts that answer no step of that question, however true.
2. **Pilot the intro first.** Draft and validate the opening lesson alone before writing the rest of the batch. Never spend authoring or voicing budget on six unvalidated lessons.
3. **Semantic slugs, never positional keys.** Name lessons for their concept (`intro`, `why-caching-works`, `in-code-lru`), never positional IDs (`m1`, `lesson-2`, `ep1`) that break downstream audio or scene caches when you insert a lesson.
4. **Separate machine checks from pedagogical judgement.** A clean linter run or a high factual-parity score never proves an audience will understand or keep watching. Report deterministic checks and human-level judgement separately.

## Setup

Resolve `<skill-dir>` to the base directory the runtime reports for this skill. When the runtime reports none, use `.claude/skills/teaching-write-lessons/` or `.agents/skills/teaching-write-lessons/`. Keep `cwd` at the user's project.

The linter needs Node.js 18 or newer and nothing else (no install, no dependencies, no network):

```bash
node <skill-dir>/scripts/lesson_lint.mjs <file>...
```

If `node` is absent or older than 18, report the gap and stop before claiming automated checks ran. Never substitute judgement for the linter.

## Commands

| Command | Purpose | Writes files? | Reference |
| --- | --- | --- | --- |
| `audit [target]` | Run `lesson_lint.mjs` and check spoken naturalness, dialogue balance, framing discipline, and from-zero ordering. Change nothing. | no | [reference/audit.md](reference/audit.md) |
| `outline <research-or-brief>` | Plan 3 to 7 modular micro-lessons with semantic slugs, one idea per lesson, payoff-first chaining, and optional `In code` companion lessons. | yes | [reference/outline.md](reference/outline.md) |
| `draft <target>` | Draft lesson script(s) behind the pilot-first intro gate, applying the From-Zero sequence, spoken-number rules, active dialogue, and visual screen cues. | yes | [reference/draft.md](reference/draft.md) |
| `review <target>` | Run a cold independent review scored harshly on Question and Stakes first and Audience Comprehension second to catch compliance theater. | no (append-only review report when requested) | [reference/review.md](reference/review.md) |

## Routing

- **Explicit command:** load its single playbook in `reference/` and follow it.
- **Bare target (no command):** route to `audit` (read-only). Never edit a file on a bare target. Offer `draft` or `review` afterward.
- **No command and no target:** ask which command the user wants and on which file or brief.
- Map natural requests: "check", "lint", or "inspect this script" means `audit`; "plan" or "break this into lessons" means `outline`; "write", "script", or "revise" means `draft`; "cold review" or "will viewers follow this" means `review`.

## Boundaries

- **Evidence gathering and primary-source verification:** use `teaching-research-topic`.
- **Unsupported prose claims, empty metaphors, and code slop:** use `anti-slop`.
- **First-impression stranger testing of hooks, titles, and concept names:** use `naive-review-panel`.
- **Voice synthesis, animation, captions, and video rendering:** use `teaching-build-video-studio`.
- **Product documentation pages (tutorials, how-to guides, reference, explanation):** use `write-docs`.

## Reference material

| File | Purpose |
| --- | --- |
| [reference/audit.md](reference/audit.md) | Read-only lint and manual pedagogical audit procedure |
| [reference/outline.md](reference/outline.md) | Framing question, semantic slugs, chaining, and `In code` split |
| [reference/draft.md](reference/draft.md) | Pilot-first intro gate, From-Zero drafting, spoken lines, and screen cues |
| [reference/review.md](reference/review.md) | Cold independent review with veto-scored comprehension gates |
| [reference/pedagogy.md](reference/pedagogy.md) | Distilled from-zero teaching and dialogue craft guide |
| [reference/templates.md](reference/templates.md) | Templates for lesson scripts and append-only review reports |
| `scripts/lesson_lint.mjs` | Deterministic Node.js 18+ script checker (`--self-test` verifies all 8 rules) |
