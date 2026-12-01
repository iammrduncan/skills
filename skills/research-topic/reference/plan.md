# `plan` — scope technical research before running anything

**Writes files?** No by default. Propose the plan in chat so the user can approve scope, downloads, and compute costs. Write a plan brief file only when the user explicitly asks.

## Procedure

### 1. Define the single framing question and concrete stakes

Write one concrete question the lesson, article, or video will answer. Attach real stakes: a cost, a file size, a latency cliff, a bug, or a surprising failure a reader cares about.

- Weak topic title: *"How DNS caching works."*
- Strong framing question: *"Why does an updated DNS record still send users to the old server for 60 minutes? Misreading TTL settings turns routine cutovers into hour-long outages."*

Draft 4 to 6 observable learner outcomes using concrete verbs: *explain, trace, calculate, diagnose, compare*. Cut any subtopic that does not answer a step of the framing question, however true it is.

### 2. Design payoff-first progression

Order the investigation so downstream authors can open on the result the reader cares about before opening up the mechanism:

1. Show the concrete result, size, or failure first.
2. Build a plain-language mental model.
3. Verify the idea on a small concrete example seen whole.
4. Explain *why* the real design beats the obvious alternative.
5. Transfer to the real artifact or primary specification.
6. Expose one plausible misconception with a real failure case.

Write one sentence per planned beat stating what it means for the framing question.

### 3. Plan the audience split

Serve non-programmers and working engineers without boring one or losing the other:

- **Main path (for everyone):** Plain language, concrete numbers, and clear diagrams. Explain each concept in plain words first, then attach its standard name (for example, *"a lookup window that replaces repeated text with back-references — called an LZ77 sliding window"*). Never require reading code or running a shell command to follow the main path.
- **`In code` track (optional programmer depth):** API calls, runtime errors, binary header offsets, memory layouts, and language-specific traps. Place these in optional beats titled `In code: <topic>` after the main path. The main path never depends on them.
- **No reader persona:** Never invent a fictional reader ("a junior developer", "Sam the SRE") in plans, briefs, or notes. Address the reader directly.

### 4. Design minimal reproducible experiments

Plan three small, verifiable evidence artifacts:

1. **Small-example script:** Under 30 lines, standard library only where possible, using small concrete values that make the mechanism visible on one page. Present it plainly — never plan to label it a "toy" example.
2. **Real-artifact check or primary-source inspection:** One real run (for example, inspecting a 4 KB SQLite page header, compressing a real JSON file with `zlib`, or testing an HTTP `Vary` header against a local server) or a pinned primary source (RFC section, pinned commit SHA, or installed source with line numbers).
3. **Surprising failure run:** One real run or counterexample that breaks an intuitive assumption and demonstrates *why* the mechanism exists.

### 5. Declare approval gates before executing

Before running anything expensive or external, list every gate clearly and wait for approval:

- **Downloads:** Any dataset, binary, container image, or weight file over roughly 50 MB — state exact size estimate, URL, and license.
- **Paid APIs or cloud compute:** Any paid endpoint, hosted GPU, or external benchmark — state cost estimate and cap.
- **Environment gaps:** Any missing local tool, hardware target, or offline constraint — state what can still be verified from local files, headers, or pinned specs instead of blocking silently.

### 6. Present the plan

Deliver six concise blocks:

1. Framing question and concrete stakes.
2. Learner outcomes (4 to 6 items).
3. Audience split (main-path beats vs. optional `In code:` beats).
4. Planned small script, real-artifact check, and failure counterexample.
5. Primary sources to pin (specs, repos, docs).
6. Approval gates (downloads, paid APIs, missing tools) and next step (`build <topic>` once approved).
