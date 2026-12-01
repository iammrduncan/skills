# review

**Writes files?** Append-only review report (such as `reviews/iteration-NN.md`) when requested. **Never edits the lesson script or source research files.**

## Why cold review exists

Fact-checking alone creates **compliance theater**: scripts that verify every number, check every formatting box, score 20/20 on paper, and still leave real viewers thinking *"I have no idea why they are telling me this or what half these words mean."*

Your job as an independent reviewer is to catch failure of purpose and failure of comprehension **first**, before scoring details.

## Procedure

### 1. Cold-read the script before opening research notes

Read the lesson script from top to bottom **without** looking at source notes or research packets yet. Record four answers in plain words:

1. What is the single framing question and what are the real stakes?
2. Where did your mental model first blur or stall?
3. Which term, formula, or jump arrived before its plain picture or small example?
4. Could a viewer explain the central mechanism afterward in ordinary words?

If you had to guess the unit's purpose after reading `intro`, that is already a blocking finding.

### 2. Score the two veto gates harshly (FIRST)

Evaluate these two criteria before anything else. **Both carry veto power:** a script that fails either gate receives `revise` regardless of how strong its technical accuracy or other scores are.

#### Veto Gate 1: Question and Stakes

- Does `intro` open immediately on one concrete question with real stakes (speed, cost, size, failure) and a real result?
- Does every later lesson answer the next step of that question and land on what its idea means for the question?
- **Automatic High (`H`) finding:** any lesson that serves no step of the framing question, any bottom-up tour of parts, or any number read aloud without saying what it proves.

#### Veto Gate 2: Audience Comprehension

Test the main path in two separate passes:

- **Non-programmer pass (arithmetic only, no coding background):**
  - **Automatic High (`H`) finding** if any main lesson depends on reading code, proves a claim without explaining how it works first, skips any step of the From-Zero order (plain picture -> small whole example -> meaning -> why -> real artifact), uses an undefined specialist word, or hides behind a vague placeholder label ("one move", "some magic step").
- **Practitioner pass (experienced engineer):**
  - **Medium (`M`) finding** if an entire lesson drags over basic computing ideas (such as what a byte or file is) instead of giving one sentence and moving on, or hides real mechanisms behind hand-waving.

Never let strong scores on formatting, examples, or accuracy carry a script that fails Veto Gate 1 or Veto Gate 2.

### 3. Run deterministic checks and verify evidence

1. **Run `lesson_lint.mjs`** (requires Node.js 18+; report the gap if absent):
   ```bash
   node <skill-dir>/scripts/lesson_lint.mjs --fail-on never <file>
   ```
   Include the exact command and findings separately in the review report.
2. **Verify every number and output against research notes:**
   Check every measurement, calculation, table value, and screen output against the research packet or runnable scripts. Flag unsupported claims or guesses dressed up as measurements as **High (`H`)**. State clearly what you executed versus what you only inspected.
3. **Check every claim about a small example against its own values:**
   Re-check statements like "no two keys share a slot" or "every score rises" directly against the example's numbers. False claims about small examples destroy viewer trust (`H` finding).
4. **Inspect spoken lines for TTS and human speech hazards:**
   Flag raw identifiers, tuples, long decimals, awkward syntax, writer asides, and acronyms or homographs a speech engine will mangle. For each one, provide the exact better spoken form.
5. **Check dialogue craft, chaining, and boundaries:**
   - In two-host scripts, verify the partner carries real misconceptions and reasoning, not straight-man filler.
   - Verify every outro poses the next lesson's opening question.
   - Flag cross-lane leaks (`see the chapter`, `toy example`, `in this lab`), fictional reader personas, coined names where standard terms exist, and defensive caveat paragraphs.

### 4. Score the rubric and emit actionable findings

Use the rubric and report layout in [templates.md](templates.md).

- Assign numbered IDs to every finding:
  - `H1`, `H2`... — **High (blocking):** breaks purpose, comprehension, factual accuracy, or main-path accessibility.
  - `M1`, `M2`... — **Medium (important):** pacing drag, weak dialogue turn, broken handoff, or awkward phrasing.
  - `L1`, `L2`... — **Low (polish):** minor wording tightening or visual clarity tweak.
- Every finding MUST include: **location** (lesson slug + line/beat), **problem**, **learner impact**, and **exact suggested fix**.
- Be strict, but do not invent defects to look thorough.

### 5. Issue verdict and record immutably

Choose one verdict:

- `revise` — Required if **either veto gate fails**, or if any `H` finding is open, or if total rubric score is below `16/20`.
- `ready_for_human` — Permitted only when both veto gates pass (`2/2`), zero `H` findings remain, and the script is ready for a real human creator or viewer to judge. Never declare final publication approval on behalf of a human.

If the user requested a review file, write a new append-only file (for example `reviews/iteration-01.md`, `reviews/iteration-02.md`). Never overwrite an earlier review iteration and never edit the script.

After the author revises a `revise` verdict, run a short verification iteration (`iteration-NN+1.md`) that checks every closed finding and re-reads every modified lesson in full.
