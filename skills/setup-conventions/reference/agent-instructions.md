# agents: `AGENTS.md` and `CLAUDE.md`

`AGENTS.md` is the one instruction source for coding agents. `CLAUDE.md` is a single line that
points to it, so no rule is written twice.

If the `engineering` skill is installed, its `generate-agent-instructions` playbook governs how the
evidence is gathered and how existing instruction files are preserved. This file gives the shape.

## The four sections

1. **Where things are.** A map: one line for each place an agent needs to find, with what is in it
   and when to read it. It names folders, not their contents.
2. **What this repo is.** A paragraph on what the project is and who it is for. Then the code, one
   line a package or folder, and how the parts fit together. It ends by saying plainly what is not
   there: "There is no test suite or CI."
3. **Rules.** What an agent must and must not do: the smallest change, the first question from
   `CONVENTIONS.md`, the branch to commit on, what never changes once it has shipped, the stack's
   fence, where secrets live, what must stay out of a public repository.
4. **Checks.** Each command, from where to run it, what it checks and what it does not. Then how
   behavior is checked when no test covers it. It ends: "Do not claim a check passed unless it ran."

## Rules for writing it

- **A map, not a list.** `AGENTS.md` does not list each phase, page or plugin. The folders hold
  them and the README's Phases list links them. So it changes only when the repository's shape
  changes: a new package, a new kind of doc, a new check.
- **Each check says what it leaves out.** "`npm run build` builds the page. It does not typecheck."
  An agent that thinks a build proves the types will report a pass that did not happen.
- **Each rule is one an agent could break.** Leave out advice that any agent already follows.
- **Record only checks that ran.** See step 3 of [apply.md](apply.md).
- **Say where instructions stop.** If the repository keeps old designs or sample instruction files,
  such as an `archive/` folder, say they are not instructions.
- **Keep `CLAUDE.md` to the pointer.** When an existing `CLAUDE.md` holds rules, move nothing
  without the owner's word: report it, and propose moving the rules into `AGENTS.md`.
- **A nested `AGENTS.md`** keeps its own scope. Do not fold it into the root file.

## Template: `AGENTS.md`

````markdown
# <project>

Read [CONVENTIONS.md](CONVENTIONS.md) before changing code. `CLAUDE.md` points here. This file is
the instruction source for coding agents.

## Where things are

- **[docs/_completed/](docs/_completed/):** what's built. A phase doc for each feature in
  `phases/`, with what the owner asked, the research, the plan, its checklist, and "What the build
  changed". Read a feature's phase doc before changing it. The README's [Phases](README.md#phases)
  list links each one.
- **[docs/phases/](docs/phases/):** later ideas, as one-page stubs. Build one only when asked, and
  never report one as running behavior.
- **[docs/research-directive.md](docs/research-directive.md):** how a phase is planned.
- **[docs/releases/](docs/releases/):** each release's short post.

## What this repo is

<What the project is, who it is for, and its shape, in two or three sentences.>

The code:
- **`<path>`:** <what it is and its one job>.
- **`<path>`:** <what it is and its one job>.

How it fits together:
- <Where the data lives.>
- <How the main parts talk to each other.>
- <Whether there is a test suite and CI, said plainly.>

## Rules

- Prefer the smallest change that meets the task. Drop an older convention when it fights that.
- Before building a feature, ask: <the first question>? Follow
  [<its section>](CONVENTIONS.md#<anchor>), and say which in the phase doc.
- `main` holds releases. Commit to the open `release/<next version>` branch, never to `main`; the
  owner merges and releases ([README: Releasing](README.md#releasing)).
- Commit as you go. When a piece of work is done and its checks pass, commit it on the open release
  branch, with a message that says what changed, so the owner only has to push. Keep unrelated
  changes in separate commits. Don't push, merge, or tag unless the owner asks.
- <What never changes once it has shipped, such as a migration, and where the new one goes.> Note
  it under `## Unreleased` in `CHANGELOG.md`, for the release's Before upgrading list.
- <The stack, and what must not be added to it.>
- <Which part owns which kind of logic.>
- <Where secrets live, and where they must never appear.>
- <Third-party behavior> comes from the installed package or the published docs. Say what you
  could not verify.
- <If the repository is public:> Do not add private hostnames, machine names, personal
  subscriptions, home-directory paths, or private project names.

## Checks

Run these from the repository root<, after the install command, with the runtime's version floor>:

- `<command>` <what it checks. What it does not check.>
- `<command>` <what it builds or writes, and when to run it.>
- `git diff --check` checks whitespace on tracked changes. New files need a separate look;
  untracked files are outside that diff.

<How behavior is checked where no test covers it: by hand, against what, as each phase doc's
checklist describes. What a check must never be pointed at, such as the owner's own data.> Do not
claim a check passed unless it ran.
````

## Template: `CLAUDE.md`

```markdown
@AGENTS.md
```
