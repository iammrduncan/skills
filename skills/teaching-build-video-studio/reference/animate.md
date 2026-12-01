# animate

**Writes files?** Yes. Writes the shared unit visual kit, modular scene source files, and 1080p key-beat QA stills.

Direct modular 1.5 to 2.5 minute scenes in the unit's registered visual style, synced to spoken word timings and gated by still inspection and an independent visual critic before full video encoding.

Before writing character rigs, motion primitives, or 2D/isometric/3D scenes, read [motion-and-characters.md](motion-and-characters.md) for animation craft, speech-driven puppet sync, visual storytelling idioms, and the visual critic defect checklist. Consult [references.md](references.md) for proven open-source render engines and style kits.

## Procedure

### 1. Resolve the unit's visual style and brand tokens

1. Read `brand.json` and `styles/registry.json` (see [styles-portfolio.md](styles-portfolio.md)).
2. Resolve the unit's primary style from the unit manifest (`"style": "<id>"`) or fall back to `registry.json["default_style"]`.
3. Read the style's `style.json` and `BRIEF.md`. If the style sets `in_code_fallback_style`, route practitioner `In code` companion lessons to that fallback style's scene directory and renderer while keeping conceptual lessons in the primary style.
4. Confirm every lesson to animate already has a verified `<lesson-slug>.timing.json` under `units/<slug>/voice/`.

### 2. Build ONE shared visual kit per unit first

Before writing or parallelizing individual scenes, create ONE shared module under `units/<slug>/lib/` (for example `units/<slug>/lib/kit.jsx` or `units/<slug>/lib/kit.js`):

- Load colors, fonts, and cast configuration dynamically from `brand.json`. Never hardcode palette hex values inside scenes.
- Export shared typography scales, badge/callout primitives, diagram layout helpers, camera or stage bounds, and the word-cue helper.
- **Never let parallel scene authors invent separate local kits.** Fragmented per-scene helpers produce drifting font sizes, clashing colors, and inconsistent framing across cuts.

### 3. Direct modular scenes with word-aligned cues

Author each 1.5 to 2.5 minute lesson as an independent scene file (`scenes/<lesson-slug>.jsx` for 2D vector styles, `diorama/<lesson-slug>.js` for 3D styles, or the path declared in `style.json`) so scenes can be directed in parallel and re-rendered individually.

Enforce two strict contracts in every scene:

1. **Word-aligned cues only.** Never hardcode frame numbers or wall-clock seconds for narration beats. Look up the spoken moment of a word via the shared matcher (applying `voice/lexicon.json` non-inline aliases so multi-word acronym expansions shift subsequent word indices identically to TTS alignment):

   ```js
   // Resolve the exact timestamp when line 2 says "evicts"
   const tEvict = cue(2, "evicts");
   const tSecondHit = wordTime(timing, 4, "cache", 1); // 2nd occurrence (0-indexed)
   ```

   If a scene uses declarative timelines instead of inline calls, record every cue in `cues.json` (see [templates.md](templates.md)) so `cue_audit.mjs` checks it automatically.

2. **HUD and safe-zone discipline.** Respect the framing mode declared by the active style and `brand.json`:
   - **2D vector explainers (structured band):** reserve a dedicated lower caption band (for example the bottom 15 to 17 percent of a `1920x1080` frame) and constrain all diagrams, axes, and labels to the upper safe stage.
   - **3D diorama / cinema styles (full-bleed):** render the viewport edge to edge with lightweight floating captions and no opaque bottom slab blocking 3D geometry. Keep hero focal geometry and floor labels clear of the lower floating caption zone.

### 4. Run `cue_audit.mjs` before capturing stills

Requires Node.js 18 or newer:

```bash
node <skill-dir>/scripts/cue_audit.mjs --lexicon <studio-root>/voice/lexicon.json units/<slug>
```

Fix every `unresolved-cue-word` or timing error before capturing stills. Never replace a broken cue with a guessed numeric fallback.

### 5. Mandatory stills and independent visual critic gate

Never jump directly from authoring scene code to full MP4 video encoding.

1. **Capture 6 to 8 key-beat stills per scene** at full `1920x1080` resolution (PNG) covering the opening frame, major diagram reveals, peak density moments, caption overlays, and closing beat.
2. **Inspect every still visually yourself.** Check for:
   - Clipped text, overlapping labels, or illegible small fonts.
   - Diagrams colliding with the caption zone or viewport edge.
   - Empty or blank frames caused by late reveal cues or unloaded fonts.
   - Palette or typography drift from `brand.json`.
3. **Run an independent visual critic pass.** Hand the rendered PNG stills and lesson timing text to a separate reviewer (a fresh subagent or human reviewer who did not write the scene code). Ask the critic to audit every still against the defect checklist in [motion-and-characters.md](motion-and-characters.md) (early flat spoilers, smoke/particles blocking numbers, edge-clipped signs, HUD collisions, truncated term cards, slides-in-3D sparsity, and narration/label mismatch).
4. Fix every reported defect, re-run `cue_audit.mjs` if cues changed, and re-capture the affected stills until the critic clears every scene.

### 6. Verification

Report three results separately before offering `render`:

- **`cue_audit.mjs` result:** exact command, total cues checked, and zero errors.
- **Stills & visual critic result:** paths to inspected PNG stills and critic sign-off (or remaining open issues).
- **Not checked yet:** motion smoothness across full frame sequences, color calibration, audio/video mux sync, and full MP4 decode (verified in [render.md](render.md)).
