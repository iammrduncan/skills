# outline

**Writes files?** Yes. Writes or updates a lesson outline file (or the outline header of a `lessons.md` script).

## Procedure

Read [pedagogy.md](pedagogy.md) and [templates.md](templates.md) before designing the sequence.

### 1. Lock one framing question with concrete stakes

Do not list lessons yet. First write one concrete question the whole unit answers and state why the audience should care using a real contrast, cost, speed, size, or failure:

- **Strong:** "An HTTP cache drops page latency from 420 ms to 6 ms, so why not cache every response forever?"
- **Strong:** "A B-tree finds one row among ten million in four disk reads, so why does a simple sorted file stall on writes?"
- **Weak:** "An overview of caching concepts and HTTP headers." (No question, no stakes, produces a bottom-up tour.)

Every lesson must answer one step of this framing question. Cut any fact or subtopic that serves no step, however true.

### 2. Fill the creator's voice and cast slot

Keep the outline portable to the creator's style. Record these choices at the top of the outline:

- **Cast mode:** Solo narrator (`Narrator`) OR two hosts (`Host` and `Partner`, using the creator's chosen names and roles).
- **Audience mix:** General curious learners and practitioners sharing the main path, unless the creator restricts the audience.
- **Voice notes:** Register, phrasing preferences, and any local banned words.
- **No fictional personas in copy:** Never refer to an invented reader ("a junior developer might think...") inside lesson scripts. Address the audience directly.

### 3. Plan 3 to 7 modular micro-lessons

Design a tight sequence where each lesson targets roughly 1.5 to 2.5 minutes of speech (about 220 to 380 spoken words, well under the 420-word ceiling):

1. **One mental move per lesson.** If a step teaches two concepts, split it into two short lessons instead of compressing both into one rushed script. More focused lessons beat fewer crowded ones.
2. **Payoff first, mechanism second.** Open `intro` on the real result and the stakes. Open each mechanism only after the viewer knows why it matters.
3. **Semantic slugs only.** Give every lesson a descriptive slug that stays stable when lessons are added or reordered:
   - Good: `intro`, `why-caching-works`, `freshness-timers`, `conditional-revalidation`, `stale-reads`, `in-code-lru`
   - Bad: `m0`, `m1`, `lesson-2`, `ep3`, `part-1`
4. **Payoff-first chaining.** Plan the outro question for every lesson right in the outline. Each lesson's outro closes its own takeaway in one clause and poses the exact question the next lesson opens on.

### 4. Decide whether `In code` companion lessons belong

Ask whether any required detail only matters to programmers writing or debugging code (library calls, header byte layouts, hash-map plus doubly-linked-list pointers, race conditions in code):

- If **yes**, place those topics in separate companion lessons titled `In code: <topic>` with semantic slugs (`in-code-lru`, `in-code-etag-handler`) placed **after** the main lessons.
- Keep main lessons 100% independent of `In code` lessons. A non-programmer finishes the framing question at the last main lesson.
- Chain `In code` lessons among themselves after the main arc.
- If **no** programmer-only depth exists, omit `In code` lessons entirely.

### 5. Write and verify the outline

Write the outline using the table structure in [templates.md](templates.md), recording for each lesson:

- Semantic slug
- Title (standard names, never coined phrases that need decoding)
- The one idea (one sentence)
- Question answered (how it advances the framing question)
- Outro handoff question (what leads into the next lesson)
- Lane (`main` or `in-code`)

End by telling the creator the outline is ready and confirming that `draft` will pilot **only the `intro` lesson first** before drafting the rest.
