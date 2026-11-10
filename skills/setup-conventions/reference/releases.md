# releases: branches, commits, release notes and the cut

`main` holds releases. Work happens on a branch named for the next version. An agent commits there
and stops. The owner merges, pushes and publishes.

## Branches

- **`main`** holds released versions, and nothing in progress.
- **`release/<next version>`** is the open branch, made from `main` after each release. All work
  for that version is committed to it. Local development runs from it.
- **A fix to a release** goes on `release/<patch version>`, made from `main`, and is merged into the
  open release branch afterwards.
- **A change with no new version,** such as a docs site that deploys from `main`, may go to `main`
  alone, when the repository's workflow does nothing for a version that is already tagged.

A repository that already has a branch model keeps it. Record the model it has in `AGENTS.md` and
the README. Propose this one only when there is none, or when the owner asks.

## Commits

- **Commit as you go.** When a piece of work is done and its checks pass, commit it on the open
  release branch, so the owner only has to push.
- **The subject says what changed, in a plain sentence,** often led by the area:
  - `Subagents: a plugin for helpers that work in the background`
  - `Plan: Mermaid diagrams in chat, as a plugin`
  - `Docs: hand work to subagents, the session label, and the computer's actors`
  - `A bot's draft stays until it's sent`
  - `Release 0.9.0`
- **One topic a commit.** Keep unrelated changes apart. A plan, its build and its docs are often
  three commits.
- **Never push, merge or tag** unless the owner asks. Give the owner the commands instead.
- **Follow the repository's own rule on trailers.** Add an agent's co-author line only where its
  instructions ask for one.
- **Commit messages are as public as the code.** No private host, machine name, home path or
  secret.

## Release notes: `docs/releases/<version>.md`

A short post for each release. The owner pastes it into chat and social posts, the release page
shows it, and an app can show it beside its update button.

- **The first line is fixed:** `<project> v<version> is out!`. A release workflow can refuse to
  publish when it is missing or names another version.
- **The second line says what the project is,** in its own headline, so the post makes sense to
  someone who has never heard of it.
- **Then the link** to the full changelog.
- **Before upgrading** appears only when the changelog has one, above the changes, in a sentence or
  two of plain words.
- **Changes:** one line for each thing a user would notice, the biggest first. Leave out
  developer-only lines unless a developer must act.
- **Credit outside contributors** in the line their work shipped in: "Thanks to <name> for the fix."
- **Plain Markdown only:** no tables, no nested lists and no bold, so it reads the same wherever it
  is pasted.
- **Copy the shape of the last file** in `docs/releases/`.

## Cutting a release

The owner cuts a release, or tells the agent to prepare one. Prepared, it is one local commit:

1. Run the repository's checks on the release branch.
2. Set the version where the repository keeps it, without making a tag.
3. In `CHANGELOG.md`, rename `## Unreleased` to `## <version> (<date>)`. Open the section with
   **Before upgrading** when the release needs one.
4. Write `docs/releases/<version>.md`.
5. Commit all of it as `Release <version>`.
6. Hand the owner the commands that merge the branch into `main`, push it, and open
   `release/<next version>`. Ask which version comes next. The default is the next minor.

Do not run step 6's commands. A push to `main` publishes.

## The release workflow's contract

When the repository publishes from CI, the workflow holds to this:

- It runs only on `main`. Release branches never publish.
- A release is a version in the manifest that has no tag yet. Any other push to `main` does nothing.
- Before anything is published it runs the checks, confirms the changelog has a section for the
  version, and confirms the notes file exists and opens with the fixed first line.
- It confirms that nothing that must never change after shipping has changed since the last tag.
- It builds and uploads what the release ships, and only then creates the tag and the release, with
  the notes file as the release's text.
- If any step fails, nothing is tagged and nothing is published.
- A version with a prerelease suffix, such as `0.3.0-rc.1`, is published as a prerelease.

Write or change a workflow only when the owner asks. Read the CI system's current documentation
first, and pin each third-party action to a commit, not a moving tag.

## Template: the README's Releasing section

````markdown
## Releasing

`main` holds releases. Work happens on `release/<next version>`, made from `main` after each
release. When the branch is ready:

```sh
<set the version, without a tag>
# CHANGELOG.md: rename "## Unreleased" to "## <version> (<date>)", with Before upgrading if it needs one
# docs/releases/<version>.md: the release's notes, shaped like the last one's
git add docs/releases && git commit -am "Release <version>"
git switch main && git merge --ff-only release/<version> && git push
git switch -c release/<next version> && git push -u origin release/<next version>
```

<What happens after the push: what is built, tagged and published, and by what.>

- **A fix to a release** goes on `release/<patch version>` from `main`, and is merged into the open
  release branch after.
````

## Template: `docs/releases/<version>.md`

```markdown
<project> v<version> is out!
<project>: <what it is, in its own headline>.

<link to the full changelog>

Before upgrading: <what a user must know or do first>

Changes:

- New: <Name> => <what it gives you>
- <one plain line for each thing worth telling>
- Bug fix: <what stopped going wrong>
```
