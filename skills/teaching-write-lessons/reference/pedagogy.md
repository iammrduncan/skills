# Teaching and Dialogue Craft Guide

This guide distills the pedagogical principles behind `teaching-write-lessons`. Apply these principles regardless of subject matter, cast setup, or delivery format.

## 1. One question with stakes, never a tour

A factually accurate tour of parts still loses viewers. People hold on to mechanisms when they are tracking an answer to a concrete question with stakes they can feel:

- **Open on the payoff and the tension.** Show the real contrast first (420 ms vs. 6 ms; four disk reads vs. scanning ten million rows; 10 MB/min vs. 1 MB/min), then ask the question that makes the mechanism necessary.
- **Make every lesson pay rent.** Each lesson answers the next step of the framing question and ends by stating what its idea changes for that question. Cut true facts that serve no step.
- **Every number proves a point.** Never read figures aloud just to report them. Pair every number with the consequence it demonstrates.

## 2. Serve two audiences without splitting the room

Technical explainers often face two audiences at once: curious non-programmers with only basic arithmetic, and working engineers who get bored quickly when taught basics.

- **Keep the main path code-free in dependencies.** Anyone should follow every main lesson from plain words, clear pictures, and real results. If brief code appears on screen as proof, speech explains what it does in ordinary language.
- **Respect practitioners' time.** Give a basic computing term (byte, hash, packet, header) one plain sentence and a visual cue at first use, never a whole lesson.
- **Attach standard names right after plain pictures.** Explain the mechanism plainly, then name it ("this is called cache invalidation" or "this is a B-tree page split"). Beginners learn the real vocabulary; engineers connect it immediately to what they know. Never coin substitute phrases that viewers have to translate later.
- **Isolate programmer-only depth in `In code:` lessons.** Put library calls, edge-case API errors, memory pointer mechanics, and code traps into dedicated `In code: ...` lessons placed after the main sequence.

## 3. The From-Zero sequence

Naming an operation and showing a benchmark proves a claim without teaching it. Build every non-trivial concept in six beats:

1. **Plain picture:** What happens, in everyday words and a clean diagram.
2. **Small whole example:** Three to five items the audience can inspect at a glance. Present made-up values plainly; never call an example a "toy" or apologize for its simplicity. Verify every statement you make about the example against its exact numbers.
3. **Meaning:** What the values stand for and what question the operation answers.
4. **Why:** Why this design beats the obvious naive alternative (for example, why a B-tree beats keeping a flat sorted array on disk when inserts arrive).
5. **Real artifact:** Transfer the exact same pattern to the real system at scale.
6. **Real failure and diagnosis:** Show a plausible wrong mental model failing and how to spot the cause.

## 4. Split instead of compressing

Micro-lessons work best at roughly 1.5 to 2.5 minutes (about 220 to 380 spoken words) carrying **one mental move**.

- When a lesson passes 420 words or introduces two unrelated ideas, split it into two focused lessons.
- Never delete the small example or skip the "why" just to hit a shorter word count.
- Chain lessons tightly: each outro closes its step in one clause and poses the exact question the next lesson opens on.

## 5. Pilot the intro and use semantic slugs

- **Pilot `intro` first.** Validate framing, tone, and clarity on the first 90 seconds before writing or voicing the remaining 3 to 6 lessons.
- **Use semantic slugs.** Name lessons `intro`, `why-caching-works`, `stale-reads`, and `in-code-lru`. Positional keys (`m1`, `lesson-2`, `ep1`) break downstream audio caches, storyboard links, and references every time you insert or split a lesson.

## 6. Dialogue craft: solo vs. two-host

Both solo narration and two-host dialogue work when used intentionally:

- **Solo narrator:** Clean, direct, and brisk. Pose the audience's likely counter-question directly ("Why not cache everything for a full day?") and answer it on the next beat.
- **Two-host dialogue:** Worth the extra voice only when the second speaker does real cognitive work:
  - Voices the tempting wrong mental model with conviction ("Just cache every response for a week and drop the database cost").
  - Makes concrete predictions and watches them break on screen.
  - Challenges hand-wavy jumps ("Wait, how does the browser know the item sold out?").
  - Carries meaningful share (at least 14% of spoken words, typically 25% to 45%, averaging 6+ words per turn).
  - Never turns into a straight-man prompt machine ("Right.", "Interesting.", "Tell me more.").

## 7. Spoken naturalness and intellectual honesty

- **Speak for the ear; prove on screen.** Round spoken figures to human scale ("about four milliseconds", "nearly zero") while keeping exact numbers, code, and tables on screen. Never read `snake_case`, function calls, array subscripts, tuples, or scientific notation aloud.
- **Skip trivial arithmetic.** State the outcome and what it changes. Keep worked math only when the derivation itself is the lesson.
- **Write clear first-pass sentences.** One idea per sentence. Concrete subject and concrete verb. No parenthetical tangents inside spoken lines.
- **Keep honesty inline, never in caveat paragraphs.** Say "we calculated this from the frame header rather than measuring it on hardware" in the sentence that states the number. Avoid defensive disclaimers.
- **Never write a reader persona into the script.** Address the audience directly instead of narrating what "a beginner programmer would assume."

## 8. Common anti-patterns

| Anti-pattern | What breaks | Fix |
| --- | --- | --- |
| Bottom-up component tour | Accurate facts with no stakes; viewers tune out | Lead with one framing question and a concrete contrast |
| Proving without teaching | Shows real scale before a small whole example | Run the six-step From-Zero sequence first |
| Straight-man second host | Fake dialogue that slows pacing without adding thought | Give the partner real misconceptions and pushback, or go solo |
| Code or notation read aloud | Unnatural speech and mangled TTS audio | Keep syntax on screen; speak plain meaning |
| Cross-lane leaks | Breaks standalone value (`see the chapter`, `in this lab`) | Teach the whole point inside the lesson |
| Compliance-theater review | High rubric score on a script that still confuses humans | Veto-score Question & Stakes and Audience Comprehension first |
