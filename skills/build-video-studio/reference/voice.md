# voice

**Writes files?** Dry-run: no. Execute: yes. Writes audio, cache records, and `timing.json` only after explicit authorization to spend TTS credits or invoke synthesis.

Synthesize narration for a unit with diff-only SHA-256 caching, double-spend protection, pronunciation control, word-level timing extraction, and `-16 LUFS` loudness normalization.

## Procedure

### 1. Validate unit inputs and slugs

Read `studio.config.json`, `voice/lexicon.json`, and the unit's `script.json` (containing semantic lesson variants and spoken lines).

- Check every lesson key is a semantic slug describing the concept (for example `kv-cache-eviction`), never a positional index (`-m0`, `-m1`, `-ep1`). Reordering positional keys swaps audio files silently.
- Check `voice/lexicon.json` for entries still flagged `"confirm": true`. Surface them during dry-run so the owner knows which pronunciations need an ear check.

### 2. Run dry-run first (mandatory default)

Before any paid API call, compute the exact work plan without sending network requests:

1. **Chunking:** split each lesson at line boundaries. Always break on explicit pause markers (`pause_after`) and keep each chunk below the provider's character limit (around 1,800 characters for multi-speaker dialogue endpoints).
2. **Lexicon expansion:** apply non-inline aliases from `voice/lexicon.json` longest-written-first on whole words (`(?<![\w-])<written>(?![\w-])`) to generate the spoken string sent to TTS. Keep captions and `timing.json` `line.text` in the written form so on-screen text stays readable.
3. **Content-addressed cache key:** hash the canonical JSON of `(provider, model, voice_id, settings, spoken_text)` with SHA-256. Exclude transient continuity fields such as `previous_request_ids` from the cache key so editing one line re-voices only the changed chunk.
4. **Report:** print cached chunk hits, uncached chunk count, exact character count to bill, and any `confirm: true` lexicon entries.

Stop here unless the user explicitly authorizes execution (and provides a character cap such as `--max-chars <N>` for paid providers).

### 3. Execute synthesis safely

When explicitly authorized to execute:

1. **Enforce the pre-call `.attempt` guard** for every uncached chunk stem (`voice/cache/<lesson>/chunk_<idx>_<hash>`):
   - If `<stem>.json` and its audio file exist, reuse them and skip the network call.
   - If `<stem>.attempt` exists without `<stem>.json`, stop immediately and alert the user. The previous request may have been billed before failing; require manual inspection rather than blind retry.
   - Write `<stem>.attempt` with an ISO-8601 UTC timestamp before sending the HTTP request.
   - On deterministic client validation failure (`HTTP 400` or `422` rejected before synthesis), remove `<stem>.attempt` and exit with the error.
   - On success, write the audio file, compute `audio_sha256`, write `<stem>.json` (request ID, character cost, alignment payload), and remove `<stem>.attempt`.
2. **Support a provider-agnostic adapter contract.** Check current provider API docs in the target project rather than assuming version-specific endpoints:
   - Cloud providers returning character or word alignments (such as ElevenLabs dialogue/TTS with timestamps or OpenAI TTS + alignment): group aligned letter/digit/apostrophe runs into word `[start, end]` intervals in seconds.
   - Local open-source engines (such as Kokoro or Piper): run synthesis locally and pair with a forced aligner if the engine does not emit word timestamps directly.
   - Every adapter writes the same per-lesson output pair under `units/<slug>/voice/`:
     - `<lesson-slug>.mp3` (or `.wav`) assembled with consistent lead silence (`0.8s`), chunk/pause gaps, and tail silence (`2.0s`).
     - `<lesson-slug>.timing.json` matching the schema in [templates.md](templates.md) (`variant` equal to `<lesson-slug>`, positive `duration` measured via `ffprobe`, and per-line `words: [[start, end], ...]`).
3. **Normalize audio loudness** to `-16 LUFS` integrated loudness (measured with FFmpeg `ebur128`) using a true-peak limiter (`-1.5 dBFS` / `0.841` linear ceiling) so every lesson and provider sits at one consistent listening level.
4. Never print, commit, or echo API keys from `.env`.

### 4. Verify timings and flag ear checks

Run `cue_audit.mjs` on the unit directory (requires Node.js 18+):

```bash
node <skill-dir>/scripts/cue_audit.mjs --lexicon <studio-root>/voice/lexicon.json units/<slug>
```

Confirm zero errors (`invalid-timing-json`, `variant-key-mismatch`, `non-monotonic-words`) and zero `missing-word-timings` warnings. Report:

- Characters billed vs. cached chunks reused.
- `cue_audit.mjs` result.
- What remains unverified by the script: listening to newly voiced clips for cadence, pronunciation of any `confirm: true` lexicon entries, and audio clipping.
