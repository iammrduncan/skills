# Templates

Copy and adapt these brand-agnostic templates for lesson scripts and append-only cold reviews. Replace the placeholder topics, speaker names, and screen entries with your own.

---

## 1. Lesson script template (`lessons.md`)

````markdown
---
title: "Why HTTP Caches Go Stale"
framing_question: "An HTTP cache drops page latency from 420 ms to 6 ms, so why not cache every response forever?"
stakes: "Caching too little overloads origin servers; caching too long serves wrong prices and sold-out inventory."
cast:
  mode: two-host # or: solo
  speakers: [Host, Partner] # or: [Narrator]
voice_notes: "Direct, conversational, plain words before formal terms."
---

# Why HTTP Caches Go Stale

**Framing question:** An HTTP cache drops page latency from 420 ms to 6 ms, so why not cache every response forever?
**Stakes:** Cache too little and origin latency spikes; cache blindly and users see stale prices or sold-out items.

## Outline

| Slug | Title | The one idea | Advances framing question by | Outro handoff question | Lane |
| --- | --- | --- | --- | --- | --- |
| `intro` | Fast answers and stale data | Speed and freshness pull in opposite directions | Sets the latency gain against stale inventory | How does a cache decide whether a stored copy is still fresh? | main |
| `freshness-timers` | Freshness timers | A response carries a lifetime in seconds so caches avoid extra trips | Shows the simplest rule for reusing a response safely | What happens when the timer expires even though the page never changed? | main |
| `in-code-lru` | In code: evicting old entries | Pairing a hash map with a doubly linked list gives constant-time eviction | Shows programmers how bounded caches drop cold keys | (closes `In code` track) | in-code |

## Lessons

### intro: Fast answers and stale data

- **The one idea:** Caching cuts latency dramatically, but blind caching serves wrong answers the moment underlying data changes.
- **Terms:** Cache: A nearby store that keeps recent answers so you skip recomputing them. Origin server: The source machine that holds the live data.

#### Beat: hook

```json
{
  "type": "compare",
  "title": "Same product page, two paths",
  "left": { "label": "Origin server", "value": "420 ms" },
  "right": { "label": "HTTP cache", "value": "6 ms" },
  "highlight": "right"
}
```

> **Host:** Fetching a product page from the origin server takes about four hundred milliseconds, while a cache answers in six milliseconds.
> **Partner:** Six milliseconds is seventy times faster. Why not tell the cache to store every page for a full week and take the database off the hook?
> **Host:** Watch what happens two minutes after the last jacket sells out. The database knows stock hit zero, yet the cache keeps handing shoppers the old in-stock page.
> **Partner:** So speed alone breaks correctness. The cache needs a rule for when a stored copy stops being trustworthy.

#### Beat: outro

> **Host:** That tension is the whole game of HTTP caching, and the first tool for managing it is a freshness timer. How does a server tell a cache how long a copy stays safe?

### freshness-timers: Freshness timers (solo narrator example)

- **The one idea:** A server attaches a freshness lifetime in seconds so caches reuse responses locally without asking permission on every click.
- **Terms:** Freshness lifetime: How many seconds a cache may reuse a response before checking back.

#### Beat: small-example

```json
{
  "type": "table",
  "title": "Four requests against a 60-second timer",
  "columns": ["Time", "Age", "Served by"],
  "rows": [
    ["10:00:00", "0 s", "Origin (stores copy)"],
    ["10:00:15", "15 s", "Cache (fresh)"],
    ["10:00:45", "45 s", "Cache (fresh)"],
    ["10:01:05", "65 s", "Stale -> check origin"]
  ],
  "highlightRow": 3
}
```

> **Narrator:** Picture a server replying with a sixty-second freshness timer at ten o'clock sharp. Every visitor during that first minute gets the cached copy in six milliseconds without waking the origin server.
> **Narrator:** Five seconds past the minute mark, the copy turns stale. The cache stops trusting it blindly and checks back with the origin.
> **Narrator:** That handles time-bounded data, yet many pages stay identical for hours after a timer expires. How can a cache check whether a page changed without downloading the whole body again?

## Pronunciation notes

- `LRU`: pronounce as letters, "L-R-U".
- `ETag`: pronounce "E-tag".
````

Supported screen `type` values (extend freely to match your animation pipeline):
- `statement`: short headline or key takeaway (`title`, `lines`, `highlight`)
- `compare`: side-by-side contrast (`title`, `left`, `right`, `highlight`)
- `diagram`: nodes and arrows (`title`, `nodes`, `edges`, `focus`)
- `table`: small inspectable example (`title`, `columns`, `rows`, `highlightRow`)
- `code`: short excerpt as proof (`file`, `lines`, `highlightLines`)
- `terminal`: exact captured output (`title`, `lines`)
- `failure`: misconception breaking on screen (`title`, `assumption`, `actual`)

---

## 2. Cold review report template (`reviews/iteration-NN.md`)

```markdown
---
unit: "http-caching"
iteration: 1
review_date: YYYY-MM-DD
verdict: revise # revise | ready_for_human
veto_passed: false
high_open: 0
medium_open: 0
low_open: 0
---

# Cold Review: <Unit Title>, Iteration 01

Append-only review record. Reviewer never edits the lesson script. `ready_for_human` is the highest internal verdict; a human creator decides publication.

## 1. Cold-read notes (before opening research)

- **Perceived framing question and stakes:**
- **Where the mental model first blurred:**
- **Terms or jumps that arrived before their picture:**
- **Plain-language takeaway test:**

## 2. Veto gates (must both score 2/2 to pass)

| Gate | Score (0–2) | Pass? | Evidence |
| --- | ---: | --- | --- |
| 1. Question and Stakes |  | yes / no |  |
| 2. Audience Comprehension (non-programmer + practitioner passes) |  | yes / no |  |

## 3. Machine lint summary

- **Command run:** `node <skill-dir>/scripts/lesson_lint.mjs --fail-on never <file>`
- **Counts:** `0 error, 0 warning, 0 info` (or list findings verbatim)

## 4. Evidence and small-example verification

- **Verified against source / executed:**
- **Inspected only (not executed):**
- **Small-example claim checks:**

## 5. Pedagogical rubric

Score each row `0` (absent/harmful), `1` (uneven), or `2` (strong). Threshold: `>= 16/20`, zero `0`s, zero open `H` findings, and **both veto gates at 2/2**.

| # | Criterion | Score | Notes |
| ---: | --- | ---: | --- |
| 1 | Question and Stakes *(VETO)* |  |  |
| 2 | Audience Comprehension *(VETO)* |  |  |
| 3 | From-Zero Progression |  |  |
| 4 | Small Example Accuracy and Transfer |  |  |
| 5 | Dual-Audience Separation (`main` vs `In code`) |  |  |
| 6 | Spoken Naturalness and TTS Safety |  |  |
| 7 | Dialogue Balance and Substance (or Solo Clarity) |  |  |
| 8 | Lesson Sizing and Chaining |  |  |
| 9 | Self-Containment and Honest Inline Wording |  |  |
| 10 | Synthesis and Takeaway |  |  |

## 6. Numbered findings

| ID | Severity | Location | Problem | Learner impact | Exact suggested fix | Status |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | High | `slug` / line N |  |  |  | open |
| M1 | Medium | `slug` / line N |  |  |  | open |
| L1 | Low | `slug` / line N |  |  |  | open |

## 7. Verdict and next step

- **Verdict:** `revise` / `ready_for_human`
- **Reason:** One concrete sentence.
```
