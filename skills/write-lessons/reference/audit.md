# audit

**Writes files?** No. `audit` is strictly read-only. Never edit the target script, even when fixes look obvious. Offer `draft` or `review` afterward if the user wants changes or a full cold review.

## Procedure

### 1. Identify the target

Locate the lesson script file or files the user named. When the user points at a directory, audit the lesson Markdown files inside it.

### 2. Run the deterministic linter

Requires Node.js 18 or newer, standard library only. Keep `cwd` at the user's project:

```bash
node <skill-dir>/scripts/lesson_lint.mjs --fail-on never <file>...
```

Add `--json` when you need machine-readable output. Pass `--min-partner-share <float>` (default `0.14`) or `--max-words <int>` (default `420`) only when the creator declared custom limits.

If `node` is missing or older than 18, report the gap clearly and stop before claiming automated checks ran. Offer the manual pedagogical audit alone, explicitly labelled as manual only.

#### Deterministic rules checked by `lesson_lint.mjs`

| Rule ID | Severity | What it catches |
| --- | --- | --- |
| `missing-framing-question` | `error` | No top-level framing question or stakes block before the first lesson |
| `positional-lesson-slug` | `warning` | Fragile positional lesson keys (`m1`, `ep1`, `lesson-2`) instead of semantic slugs |
| `raw-code-spoken` | `error` | Raw code syntax in spoken lines (`snake_case`, `foo()`, `x[0]`, tuples `(1, 8, 21)`, `::`, `->`, `=>`) |
| `unnatural-spoken-number` | `warning` | Scientific notation, long decimals, or spelled-out digit traps (`point oh`, `point zero zero`) in speech |
| `imbalanced-dialogue` | `warning` | Secondary speaker below `--min-partner-share` or averaging under 6 words per turn in multi-speaker scripts (solo scripts stay quiet) |
| `overlong-micro-lesson` | `warning` | Single lesson exceeding `--max-words` spoken words (split instead of compressing) |
| `cross-lane-leak` | `warning` | Cross-format references (`see the chapter`, `as the video shows`, `in this lab`) or calling an example a `toy` |
| `invalid-screen-json` | `error` | Fenced `json` or `screen` visual cue block that fails `JSON.parse` |

Every finding includes `Do:` (the real fix) and `Never:` (the cheap suppression to refuse).

### 3. Run the manual pedagogical audit

A zero-finding lint run never proves an audience will understand or care. Read the script with [pedagogy.md](pedagogy.md) in mind and check six areas the linter cannot judge:

1. **Framing question discipline:** Does the opening lesson state concrete stakes? Does every later lesson advance one step of that question and state what its idea means for the question? Flag bottom-up fact tours and numbers read without a point.
2. **From-Zero sequence:** For each non-trivial mechanism or math idea, does the lesson move in order: plain picture, small whole example, meaning, why this beats the obvious alternative, real artifact, and real failure?
3. **Dual-audience fit:** Can a non-programmer follow the main path without reading code? Are practitioners spared a full lesson on basics like what a byte or file is? Does programmer-only depth sit cleanly in `In code:` lessons?
4. **Spoken-line naturalness and TTS hazards:** Read each dialogue line aloud mentally. Flag awkward phrasing, writer asides, stacked clauses, and words or acronyms a speech engine may mispronounce. Supply a concrete spoken rewrite.
5. **Dialogue substance (two-host scripts only):** Beyond word share, does the partner voice tempting wrong mental models, test predictions, or push back? Flag hollow prompts even when word counts clear the threshold.
6. **Chain continuity:** Does each lesson's outro close its step and pose the exact question the next lesson answers?

### 4. Report in four separate sections

Present your audit in this exact order so machine checks and judgement never blur together:

1. **Machine findings:** Exact command executed, severity counts, and findings grouped by rule ID.
2. **Pedagogical judgement:** Specific findings from step 3, quoting exact lines and offering concrete fixes.
3. **Not checked:** Explicitly name what this audit did not verify (for example: primary-source numbers against runnable code, live voiced audio ear-check, or stranger comprehension testing).
4. **Next step:** Offer `draft` to revise the script or `review` for a full cold review against research evidence. Never declare a script "ready to publish" from an audit alone.
