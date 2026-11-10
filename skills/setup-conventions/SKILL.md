---
name: setup-conventions
description: Set a repository up to plan, build, record and release work one consistent way. Installs an AGENTS.md map with a CLAUDE.md pointer, CONVENTIONS.md, a research directive, phase docs that move from stub to plan to built, a changelog with an Unreleased section, short release notes, release branches, a docs map and CONTRIBUTING.md. Use when the owner asks to set up or standardize a repo's conventions, wants a new repo to work like their others, asks what a repo is missing before agents can work in it well, or asks to add one of these parts, such as a changelog, phase docs or release notes.
---

# Set up conventions

One way of working, installed into any repository: where each kind of fact lives, how a feature goes
from an idea to a release, and what an agent may and may not do on the way. The system is small. It
is a handful of plain files that point at one another, and each file has one job.

The system is the shape, not the words. The templates come from a real repository, and its rules
about its own product stay there. A target repository gets its own facts in the same shape.

## The rules that govern every command

1. **What the repository already says wins.** Read its instructions, conventions and docs before
   you propose anything. Keep the owner's text, names and decisions. Add what is missing and report
   what conflicts. Never replace a file a person wrote.
2. **Write only what is true.** A command goes in the checks only after it ran. A feature gets a
   phase doc only when someone planned or built it. Do not invent history, references, versions,
   rules or owner quotes to fill a template.
3. **Leave a part out when the repository has no use for it.** A private tool needs no
   CONTRIBUTING.md. A library with no user docs needs no docs map. Say what you left out and why.
4. **Publish nothing.** No push, merge, tag or release. The owner runs those.
5. **Write in plain words.** Short sentences, present tense, say what happens to whom. The owner
   reads every file this skill writes.

## Setup

Resolve this skill's own directory first: it is the parent of this `SKILL.md`. Every `reference/`
path below is relative to it. Keep the working directory at the target repository.

Read [reference/system.md](reference/system.md) before either command. It says what the parts are
and how they depend on one another.

## Commands

| Command | Purpose | Writes files? | Reference |
| --- | --- | --- | --- |
| `audit [path]` | Compare a repository with the system, part by part, and report what is there, missing or in conflict | no | [reference/audit.md](reference/audit.md) |
| `apply [part ...]` | Install the system, or the named parts, from the repository's own facts | yes | [reference/apply.md](reference/apply.md) |

Routing:

- **Explicit command** — load its reference and follow it.
- **A bare repository or path**, or "what is this repo missing?" — `audit`. Offer `apply` after the
  report.
- **"Set this repo up", "make it work like the others", "add a changelog"** — `apply`, for the
  whole system or the part named.
- **Neither is clear** — `audit`. It cannot damage the target.

`audit` never writes, even when the fix is one obvious line.

## The parts

Each part has one reference file: the rules for that part, then its template. `apply` takes these
names.

| Part | What it installs | Reference |
| --- | --- | --- |
| `conventions` | `CONVENTIONS.md`: the values, the question every feature answers first, the boundaries, the code rules | [reference/conventions.md](reference/conventions.md) |
| `agents` | `AGENTS.md`, the map, rules and checks for coding agents, and a `CLAUDE.md` that points to it | [reference/agent-instructions.md](reference/agent-instructions.md) |
| `research` | `docs/research-directive.md`: how a phase is researched and what its plan holds | [reference/research.md](reference/research.md) |
| `phases` | `docs/phases/`, `docs/_completed/phases/` and the README's Phases list | [reference/phases.md](reference/phases.md) |
| `changelog` | `CHANGELOG.md`, with `## Unreleased` and **Before upgrading** | [reference/changelog.md](reference/changelog.md) |
| `releases` | Release branches, commit rules, `docs/releases/<version>.md` and the README's Releasing section | [reference/releases.md](reference/releases.md) |
| `docs` | The docs map: which page each kind of change goes on, and the house style | [reference/docs.md](reference/docs.md) |
| `contributing` | `CONTRIBUTING.md` and the pull request form | [reference/contributing.md](reference/contributing.md) |

## Verify

Before you report:

- Every local link in a file you wrote resolves.
- Every check listed in `AGENTS.md` ran in this session, or is marked as not run with the reason.
- No template placeholder, such as `<project>`, is left in a written file.
- `git diff --check` is clean, and new files have been looked at, since that diff leaves them out.
- The report names each file created or changed, each part left out, and each question that waits
  for the owner.
