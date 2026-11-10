# changelog: `CHANGELOG.md`

The changelog is the full record of every release, newest first. Everything shorter is cut from it:
the release notes, a changelog page on a site, the text an update screen shows.

## The shape

- **A header** of two or three sentences: what the file is, what **Before upgrading** means, and
  where shorter versions appear.
- **`## Unreleased`** on top. Lines for the next release collect here.
- **`## <version> (<date>)`** for each release, with the date in ISO form: `## 0.9.0 (2026-11-10)`.
- **Before upgrading.** A release that changes stored data, bumps a dependency that users must act
  on, or needs a step by hand opens its section with one paragraph that starts
  "**Before upgrading.**". It names each change, says what it does to an existing install, and gives
  any command to run. A release with none has no such paragraph.
- **One bullet a change.**

## How a bullet reads

- **It opens with a bold sentence that says what the user gets.** Then what they see and what they
  do. "**A default bot.** Pick one in Settings › General, and launching the app opens its chat,
  where it left off."
- **It is written for the person who uses the project,** in the present tense. Say what stopped
  going wrong, not which function changed.
- **Developers get bullets of their own,** opening with who they are for: "**For plugins:**",
  "**For the SDK:**". They name the functions, fields and types that changed.
- **UI names are bold,** and a path through them uses ›: **Settings** › **General**.
- **Link the issue** a change closes, in brackets at the end of its sentence:
  `([#13](https://github.com/<owner>/<repo>/issues/13))`.
- **Credit outside work** in the bullet itself: "builds on
  [PR #11](https://github.com/<owner>/<repo>/pull/11), thanks to <the contributor's name>".
- **Name versions that move together:** "With Pages 0.3.0, …", and where the user updates them.

## When a line is written

- **In the same commit as the change.** A user-visible change adds its bullet under
  `## Unreleased`. A phase's checklist has a line for it.
- **A change that needs a Before upgrading note** adds that note under `## Unreleased` too, so the
  release's paragraph is already written when the release is cut.
- **At release,** `## Unreleased` is renamed to the version and date, and a new empty
  `## Unreleased` is added above it when the next work starts.
- **A released section is not edited,** except to fix a wrong fact. A contributor's line goes in the
  section of the release that ships it, never in an older one.

## A repository that already has a changelog

Keep its history and its format. Keep a Changelog headings, a dated list, GitHub's generated notes:
all of them work. Add only what is missing for the system to hold: an `## Unreleased` section, and
a rule in `AGENTS.md` that a change adds its line there. Propose the bullet style for new lines, and
restyle old ones only when the owner asks.

A repository with tags and no changelog starts at `## Unreleased`. Do not write sections for old
versions from memory. If the owner wants them, build each from that tag's commits, and say that is
their source.

## Template

```markdown
# Changelog

Each release of <project>, newest first. A release that <changes stored data, bumps a dependency
users must act on,> or needs a step by hand opens with **Before upgrading**. Lines for the next
release collect under Unreleased. <Where shorter versions of each section appear.>

## Unreleased
```

A section, once released, looks like this:

```markdown
## 0.5.0 (2026-11-04)

**Before upgrading.** Migration `0008_default_bot` adds a `default_profile` column to `settings`.
Every install carries on as it is.

- **A default bot.** Pick one in **Settings** › **General**, and launching the app opens its chat,
  where it left off.
- **A message you haven't sent stays in its box** when you go to another screen, reload, or close
  the app, until you send it or clear it ([#13](https://github.com/<owner>/<repo>/issues/13)).
- **For plugins:** `chats.newSession(bot, { label })` names a session of the plugin's own.
```
