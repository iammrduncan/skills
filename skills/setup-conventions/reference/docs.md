# docs: the docs map and the house style

The user docs are the pages for people who use the project. This part does not write those pages.
It installs the two things that keep them true as the code changes: a map from each kind of change
to the page that owns it, and a short house style.

If the `write-docs` skill is installed, it governs how a page is written and audited. This part says
where pages live in this repository.

## One kind per page

Sort every page into one of the four Diátaxis kinds, and keep it to that kind:

| Kind | It serves | Example title |
| --- | --- | --- |
| Tutorial | someone learning, led step by step to a result | "Your first project" |
| How-to guide | someone with a task | "Back up your data" |
| Reference | someone looking a fact up | "Commands" |
| Explanation | someone who wants to understand why | "How updates work" |

A paragraph of another kind moves to its own page, with a link. A new page is written only when no
page owns the change.

## The map

The map is a table: a kind of change on the left, the file or folder that must change with it on the
right. It lives in `CONVENTIONS.md`, under `## Docs`, unless the repository already keeps
docs-writing guidance somewhere else.

Build it from the repository:

1. List where docs live: a site's content folder, `docs/`, the README's sections, per-package
   READMEs.
2. For each kind of change the project has, find the page that describes it today: a new feature, a
   setting or command, an API, how something works, a breaking change, a screen.
3. Write one row for each. Leave out a row the project has no page for, and report the gap.
4. List the docs that are generated, and name their sources, so nobody edits the output.

Then say which docs live outside the user docs and what each is for: `CHANGELOG.md`, the README's
Phases list and Status, `AGENTS.md`, the phase docs.

## Rules

- **Docs change in the same piece of work as the code.** A phase's checklist names the pages.
- **Edit a page in place before adding one.** The smallest change that makes the docs true is the
  right one.
- **A reference page is checked against the code.** A reference page that is wrong is worse than
  none.
- **Pages describe only what exists.** A planned feature gets at most one line and a link to its
  phase doc.
- **Describe features. Do not promise security:** no "safe", "secure", "private" or "can't be
  bypassed" unless the project can prove it.
- **Screenshots show made-up data,** never a real install, and are looked at before they are
  committed.

## Template: the `## Docs` section

```markdown
## Docs

The user docs are in `<path>`, one [Diátaxis](https://diataxis.fr) kind per page<, each listed in
`<the sidebar or index file>`>.

| A change that… | Goes in |
| --- | --- |
| lets a user do something new | a how-to in `<path>`, titled with the task |
| changes a first run | `<the tutorial's path>` |
| adds or changes a setting, command, limit or file | reference: `<paths>` |
| adds or changes an API | `<the API reference's path>`, checked against the code |
| changes how something works, or why | explanation: `<paths>` |
| breaks or removes something others build on | `<where breaks are recorded>`, and a note under `## Unreleased` |
| adds or changes a screen | <its screenshot, and how it is made> |

Outside the user docs:

- **`CHANGELOG.md` `## Unreleased`:** the full record.
- **`README.md`:** the Phases list, Status, install and run.
- **`AGENTS.md`:** only when the repository's shape changes.
- **`docs/_completed/phases/<phase>.md`:** a phase moves here once it's built.

These are generated, so edit their sources instead: <each generated file, and its source>.

House style:

- Plain words and short sentences, in the present tense, with "you" for the reader.
- UI names in bold, and paths with ›: **Settings** › **General**.
- One kind per page. Link to another page rather than repeating it.
- <The project's own rules: names written in full, words it avoids.>
```
