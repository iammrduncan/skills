# apply

Installs [the system](system.md) in a repository, or the parts the owner named. **It writes files**
in the target repository. It does not commit unless the owner asked, and it never pushes, merges or
tags.

`apply` with no part installs every part the repository has a use for. `apply changelog releases`
installs those two. The part names are in the skill's command table.

## Procedure

1. **Audit first.** Follow [audit.md](audit.md), or reuse its report from this session. Tell the
   owner in two or three lines what you will write and what you will leave alone, then go on.
2. **Gather the facts each part needs,** from the repository:
   - what the project is and who it is for, from the README and the code;
   - the layout: each package or folder and its one job;
   - the checks: each command, what it covers, and what it does not;
   - where the version lives, the tags, and how the last release was made;
   - the branch model in use, from the branches and the commit history;
   - the docs that exist, and how they are sorted.
3. **Run each check before you record it.** A command that fails is recorded as failing, with its
   output in the report. A command you could not run is recorded as not run, with the reason. Never
   write "passes" for a check that did not run.
4. **Ask the owner only what the repository cannot answer,** in one message:
   - the question every feature answers first, if the project has one
     ([conventions.md](conventions.md));
   - the reference implementations to research against ([research.md](research.md));
   - whether outside contributions are welcome ([contributing.md](contributing.md)).

   Carry on with every part that does not wait on an answer. A part that does wait is written with
   its section left out, never with a made-up answer, and the report says so.
5. **Write the parts in [the order](system.md#the-order-of-the-parts).** For each one, read its
   reference, fill its template from the facts, and delete every line of the template that has no
   fact behind it.
6. **Fit what is there.** For a file that exists:
   - keep every line a person wrote;
   - add the sections that are missing, in the file's own voice;
   - move nothing and rename nothing without the owner's word;
   - when the file and the system disagree, leave the file as it is and report the conflict.
7. **Do not write history.** A project that is already built gets no back-dated phase docs, no
   invented changelog sections and no release notes for old tags. The system starts from today:
   the README's Phases list opens with one line that says what was built before it, with a link to
   the changelog or the tags. Write older records only when the owner asks and the evidence is in
   the repository.
8. **Verify,** as the skill's Verify section says.

## Hand-off

End with one short message:

- **What was written:** each file, created or changed, in a line.
- **What was left out,** and why.
- **The checks:** each one, and whether it passed, failed or did not run.
- **What waits for the owner:** each open question, with the default you would take.
- **How to use it:** add a stub to `docs/phases/` for the next idea, ask for its plan, then
  `/goal Complete docs/phases/<name>.md, reread the goal before wrapping up`.
- **The commit,** if the owner wants one: one commit for the conventions, on the branch the new
  rules name, not pushed.
