# draft

**Writes files?** Yes. Writes or revises lesson script file(s) using the format in [templates.md](templates.md).

## Procedure

Read [pedagogy.md](pedagogy.md) and [templates.md](templates.md) before drafting. If no outline or framing question exists yet, run [outline.md](outline.md) first.

### 1. Enforce the pilot-first intro gate

Check whether the `intro` lesson has already been drafted and approved by the creator:

- **If `intro` is not yet approved:** draft **only the `intro` lesson** (plus the document header, framing question, and outline table), run `lesson_lint.mjs`, and **stop**. Ask the creator to read or test-voice the intro before you write the remaining lessons.
- **Why this gate is strict:** a wrong framing question, flat register, or dull opening shows up in the first 90 seconds. Fixing `intro` alone avoids rewriting or re-voicing six lessons later.
- **Only draft the remaining lessons** after the creator approves the intro pilot, or explicitly asks for a full-batch draft.

### 2. Follow the From-Zero sequence

For every non-trivial mechanism, data structure, or math idea, build understanding in this exact order:

1. **Plain picture:** Explain what happens in everyday words paired with a clear visual cue.
2. **Small whole example:** Show a concrete example small enough to inspect completely (four cache entries, a three-node tree, four audio samples). Present its values plainly. Never call it a "toy" or apologize for its size.
3. **Meaning:** Say what the numbers or states represent and what question they answer.
4. **Why:** Show why this mechanism beats the obvious naive alternative. A script that shows *how* without *why* has not finished teaching.
5. **Real artifact:** Transfer the exact same reasoning to the real system or scale as proof.
6. **Real failure and diagnosis:** Show a plausible wrong mental model breaking in practice and how to recognize it.

Keep one mental move per lesson (~220 to 380 spoken words). If a lesson grows past 420 spoken words, **split it into two lessons** rather than compressing the explanation.

### 3. Pace for two audiences at once

Serve curious non-programmers and working engineers on the same main path:

- **Main path needs zero code reading.** Short code may appear on screen as proof, and speech explains what it does in plain words. Anyone who skips the code still learns every outcome.
- **Never slow practitioners down.** A basic computing term (byte, header, hash, pointer) gets one plain sentence and a visual cue at first use, never a whole lesson.
- **Standard names after plain pictures.** Show the idea in plain words first, then attach its real name ("this is called cache invalidation"). Never invent cutesy phrases viewers must decode.
- **Programmer-only depth goes in `In code:` lessons.** Put API quirks, memory layouts, and language-specific traps in companion `In code:` lessons after the main arc.

### 4. Write human spoken lines

Draft dialogue for the ear, not for a specification document:

- **Speak numbers naturally:** Round to the scale a listener needs ("about six milliseconds", "nearly zero", "four disk reads"). Keep exact values, long decimals, and scientific notation on screen. Never write "one point oh oh oh" or "2.67e-10" in speech.
- **Never read raw code aloud:** Keep `snake_case` names, function calls (`fetch(key)`), subscripts (`arr[0]`), tuples (`(1, 8, 21)`), and operators (`->`, `=>`, `::`) on screen. Say what they mean in plain words ("the lookup table", "the cache limit").
- **Skip trivial arithmetic:** State the result and what it changes instead of walking through addition or multiplication aloud.
- **Self-contained lessons only:** Never write "see the chapter", "as the video shows", "in this lab", or "toy example". Teach the point completely inside the lesson.
- **Honest wording inline:** Distinguish calculated, inspected, and measured claims inside the sentence that makes them ("we calculated this from the header size; we did not benchmark it"), never in a defensive caveat paragraph.
- **Note pronunciation traps:** Add a brief `Pronunciation notes` bullet at the bottom for any acronym, proper noun, or homograph a speech engine may misread.

### 5. Balance dialogue (two-host or solo)

Choose the cast mode declared in the outline:

- **Two-host mode (such as `Host` and `Partner`):**
  - Give the partner genuine intellectual work: voicing the tempting wrong mental model, predicting an outcome that breaks, spotting a contradiction, or tracing a step on screen.
  - Keep the secondary speaker at or above 14% of spoken words (typically 25% to 45%) and averaging at least 6 words per turn.
  - Never reduce a second speaker to straight-man filler ("Right.", "Why is that?", "Makes sense.").
- **Solo narrator mode (`Narrator`):**
  - Use one consistent speaker name across the script.
  - Voice the tempting counter-assumption directly ("You might wonder why we do not just cache every response for a day...") and answer it immediately.

### 6. Attach structured visual screen cues

Before each beat's spoken lines, add a valid fenced `json` block describing what appears on screen (see [templates.md](templates.md) for schemas: `statement`, `diagram`, `table`, `code`, `terminal`, `compare`, `failure`). Keep screen text concise and exact, with one focal highlight per beat.

### 7. Verify with `lesson_lint.mjs`

Run the linter immediately after writing (requires Node.js 18+; report the gap if absent):

```bash
node <skill-dir>/scripts/lesson_lint.mjs <file>
```

Fix every `error` and review every `warning` against its `Do:` and `Never:` clauses. Remember: a clean lint run verifies structural hygiene only. Recommend a cold `review` before voicing or publishing.
