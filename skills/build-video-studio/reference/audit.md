# audit

**Writes files?** No. `audit` is strictly read-only. Never modify timing files, scenes, lexicons, or config during an audit, even when a fix looks obvious.

Report timing integrity, cue alignment, studio configuration, voice cache hygiene, and visual QA readiness for a studio root, a unit directory, or individual files.

## Procedure

### 1. Identify targets

Locate the path the user named:

- A **unit directory** containing `voice/*.timing.json` and optional `scenes/`, `diorama/`, `cues.json`, or `voice/lexicon.json`.
- A **studio root** containing `studio.config.json`, `brand.json`, `styles/registry.json`, `voice/lexicon.json`, and `units/`.
- One or more individual `.timing.json`, scene (`.jsx`, `.js`, `.tsx`, `.ts`), `cues.json`, or `lexicon.json` files.

### 2. Run `cue_audit.mjs`

Requires Node.js 18 or newer. Run the checker from the user's project directory:

```bash
node <skill-dir>/scripts/cue_audit.mjs --json --fail-on never <target>
```

Pass `--lexicon <path>` when the studio's pronunciation lexicon lives outside `<target>` (for example `voice/lexicon.json` at the studio root when auditing a single unit).

If `node` is absent, report the gap and stop. Do not inspect timing JSON by eye and report that as a cue audit.

The script decides seven deterministic rules:

| Rule | Severity | What it catches |
| --- | --- | --- |
| `invalid-timing-json` | `error` | Malformed JSON or missing numeric `duration > 0` or `lines[]` |
| `variant-key-mismatch` | `error` | `timing.variant` does not match the `<slug>.timing.json` stem |
| `non-monotonic-words` | `error` | Word `[start, end]` moves backward, inverts, or exceeds `duration + 1.0` |
| `missing-word-timings` | `warning` | Spoken line has text words but an empty or missing `words[]` array |
| `unresolved-cue-word` | `error` | Scene cue or `cues.json` points to an out-of-bounds line or unspoken word |
| `unconfirmed-lexicon-entry` | `warning` | Lexicon alias still carries `"confirm": true` and needs an ear check |
| `positional-unit-key` | `warning` | Timing filename uses fragile positional numbering (`-m0`, `-m1`, `-ep1`) |

### 3. Inspect studio readiness (read-only)

When auditing a studio root or unit directory, read config and artifact directories without writing:

1. **Brand ownership (`brand.json`):** confirm palette, typography, host setup, and HUD framing are populated by the owner rather than blank placeholders.
2. **Style registry (`styles/registry.json`):** confirm `default_style` resolves to a declared style entry, its renderer and `BRIEF.md` exist, and any pinned third-party kit lists commit SHA, `LICENSE`, and checksums.
3. **Voice cache hygiene:** check `voice/cache/` for leftover `.attempt` markers (indicating an interrupted call that may have been billed) and verify every voiced `<slug>.timing.json` has a matching audio file.
4. **QA gate artifacts:** check whether 6 to 8 key-beat stills exist under `out/<unit>/stills/` before full MP4 renders exist under `out/<unit>/video/`, and whether rendered MP4s carry paired 4x4 QA contact sheets (`*-grid.png`).

### 4. Report in four separate sections

Never claim a unit or studio is healthy or ready to publish from `cue_audit.mjs` alone. Present four distinct sections:

1. **Script findings (`cue_audit.mjs`):** exact command run, file/cue counts checked, and every finding grouped by rule and severity (including its `Do:` and `Never:` guidance).
2. **Studio readiness checks:** factual status of `brand.json`, `styles/registry.json`, `.attempt` markers, and still/grid artifact presence.
3. **Not checked:** explicitly list checks the script cannot decide: visual inspection of key-beat stills, independent visual critic review, pronunciation by ear, integrated loudness (`-16 LUFS`), and full FFmpeg decode of rendered MP4s.
4. **Recommended next command:** offer the matching write command (`init`, `voice`, `animate`, or `render`) and wait for user approval before changing files.
