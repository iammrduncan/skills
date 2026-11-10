# conventions: `CONVENTIONS.md`

`CONVENTIONS.md` says how code is built in this repository, and why. `AGENTS.md` tells an agent to
read it before changing code, and every phase plan is held to it.

## What it holds

1. **The values, in one or two lines.** What wins when two good things pull apart. Example:
   "Simplicity over complexity, small over huge, light over heavy, and performance over other
   things. A smaller solution that does the job beats a rule carried over from an older design."
2. **The question every feature answers first.** Most projects have one decision that shapes
   everything after it: is this core or a plugin, public API or internal, the library or the app,
   this service or that one. The section gives:
   - the question, and its default answer;
   - the short list of what counts as the non-default answer;
   - the rules that follow, each one checkable in a review.

   A phase plan answers this question in its section 0, with the reason.
3. **The boundaries.** What the system never does, each with the reason it exists and what the
   reason protects. One short section per boundary.
4. **Code.** A list of short rules, one line each: file size and focus, dependencies, when to
   abstract, naming and comments, where input is checked, what gets a test, how state is stored.
5. **Docs.** The docs map and the house style, which the `docs` part adds
   ([docs.md](docs.md)).

## Rules for writing it

- **Every rule comes from the repository or the owner.** Read the code, the reviews in the history
  and the existing instructions. A rule nobody follows and nobody asked for is not a convention.
- **Give the reason with the rule** where the next reader would otherwise guess wrong.
- **A project with no first question has no such section.** Ask the owner once. Do not invent a
  split to fill the template.
- **Keep it short enough to read before every change.** About a page. Long reference material goes
  in the docs, with a link.
- **Do not copy another project's rules.** The template shows the shape. Its example lines are
  examples.
- **Drop a rule when it fights the smallest change that meets the task,** and say so in the commit.

## Template

````markdown
# Conventions

<The values: one or two lines on what wins when two good things pull apart.>

## <The first question, as a noun phrase: "Core or plugin", "Library or app">

<What the two answers are, in two or three sentences.> Before building a feature, ask: <the
question>? The default answer is <default>. Say which in the feature's phase doc, and why.

A feature is <the non-default answer> only when it is one of these:
- **<Criterion>:** <what it covers>.
- **<Criterion>:** <what it covers>.

Everything else is <the default answer>.

The rules:
- <A rule that follows from the split, checkable in a review.>
- <Another.>

## <A boundary, as a noun phrase>

<What the system never does, in one or two sentences, and what that protects.>
- <A consequence of the boundary.>
- <Where the one allowed exception lives, and who turns it on.>

## Code

- Keep files small and on one job. Split a file when it is hard to read in one sitting.
- Prefer few dependencies. Each one needs a reason.
- Do not add an abstraction before a second real use. A few duplicated lines are fine.
- Delete unused code before adding more. Do not leave speculative hooks, options, or empty layers.
- Name things for what they are. Comment only where the next reader would otherwise guess wrong.
- Check outside input at the edge that receives it. One check is enough.
- Test behavior that can break, against disposable data.
- <The project's own rules: its language, its storage, its limits, what is never stored in plain text.>
````

The `## Code` lines above are a starting set. Keep the ones the repository already lives by, and
replace the rest with its own.
