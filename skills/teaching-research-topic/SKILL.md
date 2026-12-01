---
name: teaching-research-topic
description: Ground a technical explainer, course lesson, article, or video in real runs, pinned primary sources, and a typed claim ledger before drafting scripts or prose. Use when scoping technical research, planning reproducible experiments, assembling a durable research packet, or auditing an existing research packet for provenance, claim honesty, and missing failure counterexamples. Includes a deterministic packet checker that needs only Node.
---

# teaching-research-topic

Technical lessons fail when authors write from memory, copy vendor benchmarks as fact, or lose the scripts behind their numbers. This skill turns a technical subject into one durable research packet before any lesson, article, or video is drafted.

## Invariants governing every command

1. **Never upgrade a claim kind.** Never present an unrun calculation, guess, or publisher marketing claim as an observed or locally measured result.
2. **Make the packet the durable record.** Scratch directories disappear. Record every script in full (under 30 lines where possible) with its SHA-256 hash, exact command, verbatim output, run date, and software stack.
3. **Never report a packet clean from the linter alone.** The checker decides eight structural and provenance rules. It cannot prove that a script matches a claim or that a source says what the ledger asserts. Report machine findings and manual judgement separately, and name what you did not check.
4. **Ask before expensive actions.** State a size or cost estimate and wait for approval before large downloads, paid API calls, or heavy compute.

## Setup

Resolve `<skill-dir>` to the base directory the runtime reports for this skill. When the runtime reports none, check `.claude/skills/teaching-research-topic/` or `.agents/skills/teaching-research-topic/`. Keep cwd at the user's project.

Run the deterministic checker with Node.js 18 or newer, standard library only, no install step:

```bash
node <skill-dir>/scripts/claim_lint.mjs <file>...
node <skill-dir>/scripts/claim_lint.mjs --json --fail-on warning <file>
node <skill-dir>/scripts/claim_lint.mjs --self-test
```

Pass `-` to read from stdin. Exit `0` means clean at the selected `--fail-on` threshold (`error`, `warning`, `info`, or `never`). Exit `1` means findings reached the threshold. Exit `2` means an argument or read error.

If Node is absent, report the gap and stop before claiming machine checks ran. Do not silently substitute judgement for running the script.

## Commands

| Command | Purpose | Writes files? | Reference |
| --- | --- | --- | --- |
| `audit [target]` | Run `claim_lint.mjs` and review provenance, claim-kind honesty, and counterexamples. Change nothing | no | [reference/audit.md](reference/audit.md) |
| `plan <topic>` | Define the framing question, stakes, audience split, minimal experiments, and approval gates | no (writes brief only when asked) | [reference/plan.md](reference/plan.md) |
| `build <topic>` | Execute small scripts, inspect pinned sources, and write the durable research packet | yes | [reference/build.md](reference/build.md) |

## Routing

- **Explicit command:** Load its single playbook under `reference/` and follow it.
- **Bare target (a packet path with no command):** Run `audit`. It is read-only and cannot damage the target. Offer `build` or targeted fixes afterward.
- **No command and no target:** Ask which command (`audit`, `plan`, or `build`) the user wants, and on what target or topic.
- Requests to "check", "review", "verify", or "lint" a packet route to `audit`. Requests to "plan", "scope", or "design experiments" route to `plan`. Requests to "research", "investigate", or "build a packet" route to `build`.

Never edit a file during `audit`, even when a fix looks obvious.

## Reference material

| File | What it holds |
| --- | --- |
| [reference/audit.md](reference/audit.md) | Read-only audit procedure, linter rules, and four-section report format |
| [reference/plan.md](reference/plan.md) | Framing question, audience split, experiment design, and approval gates |
| [reference/build.md](reference/build.md) | Durable packet assembly, script recording, and verification steps |
| [reference/claim-ledger.md](reference/claim-ledger.md) | The nine claim kinds, inline honesty phrasing, and common overclaim traps |
| [reference/templates.md](reference/templates.md) | Reusable Markdown template for a durable `research.md` packet |
| `scripts/claim_lint.mjs` | Deterministic eight-rule checker with `--self-test` |

## Boundaries

- **Prose polish and slop review:** Use `anti-slop` to audit finished prose, code, or repository layout.
- **Lesson scripting and teaching drafts:** Use `teaching-write-lessons` once the research packet passes audit.
- **Audio, animation, and video production:** Use `teaching-build-video-studio` to turn scripted lessons into rendered videos.
- **Product and API documentation:** Use `write-docs`.
