# phases: phase docs and the README's Phases list

A phase is one feature or one piece of work, with one doc that follows it from idea to built. The
doc is the plan, the goal an agent works to, and afterwards the record of what was done and checked.

## The three states

| State | Where | What the doc holds |
| --- | --- | --- |
| Stub | `docs/phases/<name>.md` | A title, one or two lines on what it is, the answer to the first question, and "Not planned yet." |
| Planned | `docs/phases/<name>.md` | The full plan: sections 0 to 5, with a status line that says planned and not built |
| Built | `docs/_completed/phases/<name>.md` | The same doc, its checklist ticked, with "What the build changed" |

Name the file for the feature, in lowercase with hyphens: `default-bot.md`, `web-search.md`.

## The sections of a plan

In this order. Sections 0 to 5 are the research directive's.

- **Title and summary.** What the owner or user gets, in two or three plain sentences or a short
  list.
- **Status.** One paragraph: planned or built, on which date, for which version, researched against
  what. It says when claims in the plan were not checked, and it links to "What the build changed"
  once that exists.
- **What the owner asked.** The owner's own words, quoted, each with its date. Later answers are
  added, not merged into the first. This is what the plan is held to.
- **0. The first question,** answered, with the reason. Leave it out when the project has none.
- **1. Research.** The references, other products, and the repository today, as
  [research.md](research.md) says.
- **2. Key takeaways.** A numbered list of what the research decided.
- **3. Implementation.** What changes, part by part, with the code that matters shown. It ends with
  three things:
  - a **What changes** table: part, change, lines;
  - **Not in this phase:** what was considered and left out;
  - the **size**: lines, files, requests, dependencies.
- **4. Checklist.** See below.
- **5. Open questions.** Numbered. Each has a *Default:* the agent takes if the owner does not
  answer, and what the other answer would cost. When the owner answers, write the answer and its
  date in place.
- **What the build changed.** Added when it is built: every place the build differs from the plan,
  what the checks ran against, and the real size beside the planned one.

## The checklist

The checklist is what makes the doc a goal. Write it so each line can be shown true or false.

- **Group it by milestone,** in build order: `M1. Store and API`, `M2. The screen`, `M3. Docs and
  checks`. A milestone leaves the project working.
- **Each line names its proof:** the command, the request and its answer, the screen and its size.
  "`GET /api/settings` shows it, and it survives a reload", not "settings work".
- **Say what checks run against:** disposable data, another port, a mock. Name what a check must
  never touch.
- **Include the docs and the record:** the changelog bullet, the pages to update, the repository's
  own checks, and the commit on the release branch.
- **Bounds.** One paragraph after the lines: the expected size, and when to stop and ask. "About 40
  lines and one migration. Stop and ask if it needs a new route, a second migration, or more than
  80 lines."
- **What only a person can check** goes in its own list: a real phone, a real account, a real
  reader. Those lines stay unticked for the owner.
- **Tick a line only when its check ran.** A line that could not be checked stays unticked, with the
  reason beside it.

## Moving a phase to built

1. Tick what ran. Leave the rest, with reasons.
2. Write "What the build changed".
3. Update the status line: built, the date, the version.
4. Move the file to `docs/_completed/phases/`, with `git mv`.
5. Fix every link to it and from it. Its links to stubs now climb one folder more.
6. Check the README's line, link it to the new path, and mark its version.

## The README's Phases list

One line a phase, in the order the work will be done:

```markdown
## Phases

In order of execution priority. Checked phases are built. Built phases link to their phase docs in
`docs/_completed/phases/`. The rest are one-page stubs in `docs/phases/` until they're planned.

- [x] [Default bot](docs/_completed/phases/default-bot.md) (core; 0.5.0): launching the app opens
  the bot the owner picked
- [ ] [Web search](docs/phases/web-search.md) (plugin): bots search and read the web, and cite it
```

The brackets hold the answer to the first question, then the version once it ships. The text after
the colon says what the user gets. `AGENTS.md` does not repeat this list.

## Template: a stub

```markdown
# <Name>

<What it is, in one or two sentences, from the user's side.>

**<The answer to the first question>.** <Why, in a sentence or two, with links to the phases it
builds on.>

Not planned yet.
```

## Template: a plan

````markdown
# <Name>

<What the owner or user gets, in two or three plain sentences.>

Status: planned on <date>, not built. Researched against <the references that were read>. Where
this plan says *likely*, it wasn't checked.

## What the owner asked

On <date>: "<the owner's words>"

## 0. <The first question>

**<The answer>.** <Why. What the other answer would have needed.>

## 1. Research

### The references

**<Reference>** (`<repository or docs path>`<, what was read>):
- **<Finding>:** "<quote>" (`<file>:<line>`).
- **Not documented:** <what could not be found>.

### <The project> today

- **<Area>.** <How it works now> (`<file>:<line>`).

## 2. Key takeaways

1. **<Decision>.** <The research that supports it.>

## 3. Implementation

### <A part>

<What changes, with the code that matters.>

### What changes

| Part | Change | Lines |
| --- | --- | --- |
| `<path>` | <the change> | <about N> |

Size: <lines, files, requests, dependencies>.

### Not in this phase

- **<What was left out>,** <and why or until when>.

## 4. Checklist

<What the checks run against, and what they must never touch.>

**M1. <Milestone>**
- [ ] <A line that names its proof.>

**M2. Docs and checks**
- [ ] `CHANGELOG.md`, under `## Unreleased`: "<the bullet>"
- [ ] <The pages that change, and what each now says.>
- [ ] <The repository's checks> pass.
- [ ] `git diff --check` passes, and new files have been looked at.
- [ ] One commit on `release/<version>` says what changed. Not pushed.

**Bounds.** <The expected size.> Stop and ask if <the signs the plan was wrong>. Out of scope:
[Not in this phase](#not-in-this-phase).

**The human checks these by hand:**
- [ ] <What only a person can check.>

## 5. Open questions

1. **<The question>**
   - *Default:* <what the agent does without an answer>.
   - <What the other answer would cost.>
````
