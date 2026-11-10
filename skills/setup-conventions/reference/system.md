# The system

Read this before `audit` or `apply`. It says what each file is for, how a piece of work moves
through them, and which rules hold the system together.

## The files

Each kind of fact has one home. A file links to another file's facts. It does not repeat them.

| File | Its one job |
| --- | --- |
| `AGENTS.md` | The instruction source for coding agents: a map of where things are, what the repository is, the rules, and the checks |
| `CLAUDE.md` | One line, `@AGENTS.md`, so every agent reads the same instructions |
| `CONVENTIONS.md` | How code is built here and why: the values, the question every feature answers first, the boundaries |
| `README.md` | What the project is, the Phases list, install and run, Releasing, Status |
| `docs/research-directive.md` | How a phase is researched, and the sections every plan has |
| `docs/phases/<name>.md` | Work not built yet: a one-page stub, then a full plan |
| `docs/_completed/phases/<name>.md` | Work that is built: the plan, its ticked checklist, and what the build changed |
| `CHANGELOG.md` | The full record of every release, newest first, with `## Unreleased` on top |
| `docs/releases/<version>.md` | A short post for each release, to paste anywhere |
| `CONTRIBUTING.md` | What an outside contributor needs: the terms, the branch, the checks, the rules |
| The user docs | Pages for the people who use the project, one Diátaxis kind per page |

## How a piece of work moves

1. **An idea becomes a stub.** One page in `docs/phases/`, ending "Not planned yet.", and an
   unchecked line in the README's Phases list.
2. **The owner asks for a plan.** The agent researches it as the research directive says and
   rewrites the stub as a full phase doc: what the owner asked, the research, the takeaways, the
   implementation, a checklist with bounds, and open questions with a default for each.
3. **The owner answers.** Each answer is recorded in the phase doc with its date.
4. **The agent builds it** on the open release branch, in small commits, ticking a checklist line
   only when that check ran. The phase doc is the goal: `/goal Complete <phase-doc>.md, reread the
   goal before wrapping up`.
5. **The record is closed.** The phase doc gains "What the build changed", moves to
   `docs/_completed/phases/`, and the README's line is checked and marked with its version. The
   change gets a bullet under `## Unreleased`, and the user docs say what is now true.
6. **The owner releases.** `## Unreleased` becomes the version's section, a short post goes in
   `docs/releases/`, one release commit is made, and the owner merges and pushes.

## What holds it together

- **Plan before code.** A feature has a phase doc before it has a commit. A one-line fix does not
  need one.
- **A stub is not a feature.** Nothing in `docs/phases/` is built unless the owner asks, and nothing
  there is ever reported as running behavior.
- **A map, not a list.** `AGENTS.md` says where to look. It does not list every phase or every
  page, so it changes only when the repository's shape changes.
- **The record says what happened.** A checklist line is ticked when its check ran. What only a
  person can check is listed apart and stays unticked. A miss is written down, not explained away.
- **The owner decides and publishes.** Open questions go to the owner with a default. The agent
  commits. The owner pushes, merges and tags.
- **Small beats complete.** The smallest change that meets the task wins over an older convention.

## Names the repository already has

A repository may already plan work under another name: goals, objectives, milestones, RFCs, ADRs.
Keep its name and its folders, and map the system onto them. Do not install phase docs beside a
planning system that is in use. `audit` reports the overlap and the owner chooses.

The same holds for every file: a `CONTRIBUTING.md`, a changelog in Keep a Changelog form, or a
`docs/` site that already works stays as it is. The system fills gaps.

## The order of the parts

Later parts link to earlier ones, so install in this order:

1. `conventions`
2. `agents`
3. `research`
4. `phases`
5. `changelog`
6. `releases`
7. `docs`
8. `contributing`
