# research: `docs/research-directive.md`

The research directive is one short page that an agent reads beside any research task. It names
what the project measures itself against, and the sections every phase plan has. It is why two plans
written a month apart look alike.

## What it holds

1. **The references.** The projects, products and docs this one learns from, as links. They are the
   owner's choice.
2. **The conventions,** by link, and the values in the owner's own few lines.
3. **Where code goes:** one line for each place a plan may put work.
4. **What a phase plan has:** the numbered sections, in order.
5. **The goal line:** the plan must be complete enough that the owner can run
   `/goal Complete <phase-doc>.md, reread the goal before wrapping up`.

## How research is done under it

These rules belong in the plan's research, and `apply` should not weaken them:

- **Read the reference itself.** The source, at a named revision, or the published docs. Quote it,
  and cite the file and line or the page: `src/routes/index.tsx:42`, `/docs/get-started`.
- **Say what was read and what was not.** "Docs only." "Not documented." "Nothing on this in X."
  A claim that was not checked is marked *likely* or *unverified*, and the plan's status line says
  that such claims are there.
- **Date the reading.** "Read from each tool's docs and source on 2026-11-07." A later look gets its
  own dated block. It does not rewrite the earlier one.
- **Read this repository too.** A "today" section says how the code works now, with file and line,
  before the plan says what changes.
- **Turn research into takeaways.** Section 2 is a numbered list, each line a decision the research
  supports. A reader who skips section 1 can still follow the plan.
- **Count what the plan costs:** lines, files, requests, dependencies. The implementation section
  ends with its size, and the checklist's bounds come from it.

## Rules for writing the directive

- **The references come from the owner.** Use the ones they name, or the ones the README and the
  credits already cite. With none, write the heading and one line that says the owner adds them. Do
  not pick references for the owner.
- **Keep the owner's own words** for the values, typos and all, when they wrote them. The directive
  is theirs.
- **Section 0 is the first question** from [conventions.md](conventions.md). A project with no
  first question starts its plans at section 1.
- **Keep it to one page.** It is read at the start of every research task.

## Template

````markdown
# Research Directive

Use this doc alongside a research task given to you.

Our reference implementations we glean inspiration from are the following:

- <link> (<what it is, and why it is a reference>)
- <link>

Keep in mind our conventions: [CONVENTIONS.md](../CONVENTIONS.md).

<The values, in the owner's words: what wins when two good things pull apart.>

Remember:

- first ask: <the first question>? ([<its section>](../CONVENTIONS.md#<anchor>))
- <what kind of code> goes into `<path>`
- <what kind of code> goes into `<path>`

Phase plans should have

0. <the answer to the first question>, and why.
1. research against references and inspiration.
2. key takeaways
3. implementation details on how to do it.
4. checklist and bounded goals.
5. open questions to human as needed.

A user should be able to use `/goal Complete <phase-doc>.md, reread the goal before wrapping up`.
````
