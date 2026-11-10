# contributing: `CONTRIBUTING.md` and the pull request form

`CONTRIBUTING.md` tells an outside contributor what they need and nothing more: the terms, what to
do before starting, how to send a change, the checks, and the rules every change keeps. The pull
request form asks for the same things again at the moment they matter.

Install this part only where outside contributions are welcome. A private repository, or one the
owner keeps closed, does not need it: say so in the report and leave it out. When the README, the
license and the remote do not settle it, ask the owner.

## What it holds

1. **The terms.** The license, and that a contribution is published under it. Whether there is a
   contributor agreement or a sign-off line. The code of conduct, if there is one. State only what
   the repository's own files say. Do not add an agreement, a sign-off rule or a code of conduct
   that is not there.
2. **Before you start.** Where a security problem goes (privately, never in a public issue), where
   a bug goes, and that a large change or a new idea is talked through first so it fits the Phases
   list.
3. **Send a change.** The branch a pull request targets, how to set up a copy, small commits, docs
   in the same pull request, the checks, then the pull request.
4. **The checks,** as a table: command, what it checks. Take them from `AGENTS.md`. Only checks that
   ran go in.
5. **The rules every change keeps.** The few from `CONVENTIONS.md` and `AGENTS.md` that a reviewer
   checks on every pull request, each in a line, with a link for the rest.
6. **A line for coding agents:** they read `AGENTS.md`, which holds the same rules.

## How outside work is taken in

Say this in the file, so a contributor knows what to expect:

- A maintainer reviews the pull request and may build the change again in the project's own way.
- The contributor is credited whichever way it ships: as a co-author of the commit, by name in the
  changelog line and the release notes, and in a comment on their pull request that says what
  shipped and what changed on top.

The `review-contribution` skill, when it is installed, is the procedure for the maintainer's side.

## Rules for writing it

- **Keep it to the essentials.** A longer contributor guide, if there is one, gets a link.
- **Every command in it ran.** A contributor who follows the file must get the result it promises.
- **Match the branch model** in [releases.md](releases.md). If pull requests target `main` while
  work happens on a release branch, say which a fix targets and which a feature targets.
- **A public repository's rule about private names** belongs here as well as in `AGENTS.md`, and it
  covers commit messages, which no file check sees.

## Template: `CONTRIBUTING.md`

````markdown
# Contributing to <project>

Thank you for helping. Fixes, documentation, bug reports and ideas are all welcome. This file has
the essentials.

## The terms

- <project> is under the [<license name>](LICENSE). What you contribute is published under it.
- <Whether there is a contributor agreement or a sign-off line. Say so when there is neither.>
- <The code of conduct, with a link, if the repository has one.>

## Before you start

- **A security problem?** Report it privately<, as [SECURITY.md](SECURITY.md) says>. Never in a
  public issue.
- **A bug?** Open an issue with <what to include: your system, what you ran, what you saw>.
- **A large change or a new idea?** Say what you plan in an issue first, so that it fits the
  [Phases](README.md#phases) list. Each planned piece of work is a phase doc in `docs/phases/`.

## Send a change

1. Fork the repository, and make a branch from `<the branch pull requests target>` for one change.
2. Set up your copy. You need <the runtime and its version floor>:

   ```sh
   <the install command>
   <the check command>
   ```

3. Make the change in small commits. Each message says what the commit does.
4. Update the documentation in the same pull request: every page that describes what you changed.
5. Add a line under `## Unreleased` in [CHANGELOG.md](CHANGELOG.md) that says what a user gets.
6. Run the checks below, then open a pull request. Its form asks what the change does and why,
   which checks you ran, and which pages you changed.

## The checks

Run these from the repository root before each commit:

| Command | What it checks |
| --- | --- |
| `<command>` | <what it checks> |

## The rules every change keeps

- **<A rule a reviewer checks on every change>.** <One sentence.> [CONVENTIONS.md](CONVENTIONS.md)
  lists this rule and the others.
- **The repository is public, and so are commit messages.** Never put in them machine or host
  names, addresses, account or secret names, secret values, or private paths.
- **Pages describe only what exists.** A planned feature gets one line and a link to its phase doc.

## How your change ships

A maintainer reviews it, and may build it again in the project's own way. Either way you are
credited: as a co-author of the commit, by name in the changelog and the release notes, and in a
comment on your pull request that says what shipped.

If you work with a coding agent, it reads [AGENTS.md](AGENTS.md), which holds the same rules.
````

## Template: `.github/pull_request_template.md`

```markdown
## What this changes, and why

<!-- Say what the change does and why. Link the issue or the phase doc it belongs to. -->

## Checks you ran

<!-- Tick what you ran and passed. -->

- [ ] `<command>`
- [ ] `<command>`

## Documentation

- [ ] The pages that describe what this changes are updated in this pull request, or nothing that a
      page describes has changed.
- [ ] `CHANGELOG.md` has a line under `## Unreleased`.

## Before you send it

- [ ] The files and the commit messages hold no machine or host names, no addresses, no account or
      secret names, and no private paths.
```
