# audit

Compares a repository with [the system](system.md), part by part. **It writes no files.** It does
not fix what it finds, even a one-line gap. Offer `apply` when the report is done.

## Procedure

1. **Read the instructions first.** `AGENTS.md`, `CLAUDE.md`, `CONVENTIONS.md`, `CONTRIBUTING.md`
   and any nested copies, then the README. They may already name a planning system, a branch model
   or a changelog form. What they say is the baseline, not a defect.
2. **Look at the repository itself.** The manifest and where the version lives, the scripts that
   check and build, the CI workflows, the branches and tags (`git branch -a`, `git tag`), the last
   thirty commit subjects, and the folders under `docs/`.
3. **Place each part** in one of four states, with the file and line that shows it:

   | State | Meaning |
   | --- | --- |
   | Present | The part is there and does its job |
   | Present in another form | The repository does this job its own way, such as goals for phases or Keep a Changelog for the changelog |
   | Missing | Nothing does this job |
   | In conflict | Two files disagree, or a file says something the repository shows to be false |

4. **Check that the parts agree.** Read each part's reference for its rules, then look for these:
   - `CLAUDE.md` repeats or contradicts `AGENTS.md` where it should point to it.
   - A check named in `AGENTS.md` has no script behind it, or a script the checks leave out.
   - A line in the README's Phases list links to a file that is not there, or is checked while its
     doc is still in `docs/phases/`.
   - A built phase doc has no "What the build changed", or has unticked lines with no reason.
   - A stub in `docs/phases/` is described somewhere as working.
   - `CHANGELOG.md` has no `## Unreleased`, or a tag has no section.
   - A tagged version has no `docs/releases/<version>.md`.
   - `main` holds work in progress where the rules say it holds releases.
   - A private host, machine name, home path or secret is in a tracked file of a public repository.
5. **Decide what does not apply.** A part the repository has no use for is "not needed", with the
   reason. It is not a gap.

Do not run the repository's checks in this command. Say which exist. `apply` runs them before it
records them.

## Report

Lead with one line: how much of the system is in place. Then:

| Part | State | Evidence | What `apply` would do |
| --- | --- | --- | --- |
| `agents` | Missing | no `AGENTS.md`; `CLAUDE.md:1-40` holds the rules | Write `AGENTS.md` from those rules, and make `CLAUDE.md` point to it |

After the table:

- **Conflicts**, each with both sides quoted and the question for the owner.
- **Parts not needed**, with the reason.
- **What only the owner can say**: the references to research against, the question every feature
  answers first, whether outside contributions are welcome.
- **The order** `apply` would take.

Report only what you read. A guess is marked as one.
