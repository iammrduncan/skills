# Motion, Character Rigs, and Visual Craft

**Writes files?** Reference only (read-only). Load alongside [animate.md](animate.md) when designing characters, visual kits, 2D motion, isometric cutaways, or 3D dioramas.

Pipeline plumbing keeps frames in sync; visual craft makes viewers understand and keep watching. Use this guide to design original visuals and animations that match the owner's `brand.json` without falling back on flat slides.

## 1. Pure-function timeline and motion primitives

Render every frame as a pure function of time `t` in seconds (derived from `frame / fps`). Never drive animation with `requestAnimationFrame`, `Date.now()`, or unseeded `Math.random()`, or stills and sharded renders will diverge.

Build your shared unit kit on six deterministic primitives:

```js
export const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smoothstep = (n) => { const p = clamp(n); return p * p * (3 - 2 * p); };
export const easeOut = (n) => 1 - (1 - clamp(n)) ** 3;
```

Apply four pacing rules to every scene:

1. **Physical overshoot for pop-ups:** hinged cards, tabs, and 3D structures feel alive when they spring open fast with 8 to 15 percent overshoot and a 2 to 3 cycle damped quiver settling within ~0.8 to 1.0 s. Avoid linear slides or generic opacity fades when a fold or physical entrance fits the medium.
2. **Stagger sibling reveals:** offset consecutive items in a row, list, or village cluster by `0.06` to `0.12` s so the eye tracks order instead of seeing a flat block pop in at once.
3. **Hold after every key number:** keep a newly revealed metric, formula, or verdict readable and still for at least `1.5` to `2.5` s before moving the camera or swapping beats.
4. **Move one focal thing at a time:** ambient life (gentle breeze sway, slow idle breathing, drifting particles) stays subtle so it never competes with the spoken visual beat.

## 2. Designing and animating original characters (or going faceless)

Read `cast` from the owner's `brand.json`. Never clone another creator's mascots or personas. Choose the cast shape that fits the subject:

- **Faceless / mechanism-only:** best for pure hardware cutaways, architecture autopsies, and tight code walkthroughs where the object carries all attention.
- **Solo narrator avatar:** one compact corner host who reacts and directs attention without taking stage space.
- **Two-host dialogue cast:** give the two hosts distinct silhouettes, heights, and one accent color each from `brand.json` so viewers identify speakers before reading a caption badge.

### Speech-driven `talkAmount` from `timing.json`

Drive mouth movement, gesture bounce, and speaker emphasis directly from aligned word intervals in `timing.json` — no separate lip-sync pipeline required:

```js
// Returns 0..1 syllable-rhythm speech activity for `who` at time `t` (seconds).
export function talkAmount(timing, who, t) {
  for (const line of timing?.lines ?? []) {
    if (line.who !== who || t < line.start - 0.05 || t > line.end + 0.05) continue;
    for (const [a, b] of line.words ?? []) {
      if (t >= a && t <= b) {
        const syllables = Math.max(1, Math.round((b - a) / 0.16));
        const u = (t - a) / Math.max(0.01, b - a);
        return 0.2 + 0.8 * Math.abs(Math.sin(Math.PI * u * syllables));
      }
    }
    return 0;
  }
  return 0;
}
```

### 2D SVG character rig anatomy

Build 2D vector characters as layered `<g>` groups so small deterministic transforms bring them to life without complex skeletal tooling:

1. **Layers (back to front):** grounded shadow ellipse -> torso/body -> head -> eyes -> eyebrows/expression -> mouth -> optional prop/pointer.
2. **Idle life:** gentle breathing (`scaleY` +/-1.5% on `sin(t * 2.1)`), deterministic blink (`~0.14 s` every `3.6` to `4.4 s`, offset per host so hosts never blink in lockstep).
3. **Speaking motion:** open mouth height/shape proportionally to `talk = talkAmount(timing, who, t)`, add a subtle `2` to `4 px` vertical talk hop, and gently lean or glance toward the active diagram when explaining and toward the partner when listening.
4. **Mood presets:** expose 4 to 6 simple named moods (`neutral`, `curious`, `surprised`, `thinking`, `happy`, `skeptical`) driven by beat or cue timestamp so a host visibly reacts to a surprising run result.
5. **Placement:** keep 2D hosts anchored cleanly near a lower corner or side margin outside the main diagram bounding box; never overlap labels or axes.

### 3D layered-card / T-card puppet anatomy

For 3D diorama worlds (such as cardstock or miniature sets), build characters as lightweight multi-plane puppets rather than heavy sculpted meshes:

1. **Zero-clipping layered separation:** separate front body, depth profile card, hat/cap, satchel/prop, and articulated limbs by small local `z` offsets (`0.04` to `0.08` world units) so cards never slice through one another when rotating or walking.
2. **Programmatic clip check:** run a geometry intersection check across standing and stride poses before rendering stills; fix any intersecting plane pair before animating scenes.
3. **Living staging:** place puppets directly on the diorama's paths or plazas at consistent world scale (`heroHeight`), animate talk-hop and gentle arm gestures from `talkAmount(timing, who, t)`, and smoothly yaw them toward the landmark or partner they address.

## 3. Visual storytelling by style idiom

Each visual engine succeeds for a different reason. Never treat a richer medium as a 3D frame around 2D bullet points.

### A. 2D vector explainers (React / SVG / Remotion)

- **Progressive disclosure:** build the empty container first, populate one small concrete example, highlight the exact change or bottleneck in a single accent color, then transition to real-artifact numbers.
- **Typographic restraint:** size long titles responsively so headers always clear top-right maps or badges by at least `80 px`. Keep one clear focal table or chart per beat — never stack three competing panels at once.
- **Caption band contract:** reserve the bottom 15 to 17 percent of a `1920x1080` frame for the caption band (or match `brand.json`), leaving the upper safe zone completely clear for diagrams.

### B. Isometric technical cutaways (pure SVG solids)

- **The machine is the explanation:** map dataflow or hardware subsystems 1-to-1 onto physical solid geometry (rails, carriages, dial gauges, routed buses, memory banks, exploded assemblies — roughly 40 to 150 purposeful parts) instead of generic labelled rectangles.
- **Solids with directional shading, never wireframes:** paint faces back-to-front by projection depth with distinct directional tones (`top` lightest, directional sides shaded) and no dashed hidden lines.
- **Four-level tone hierarchy:** ground/base (lowest contrast) -> chassis/frame -> active mechanism -> **one** highlighted focal element at a time in the brand's signal accent.
- **Every line resolves:** wire callouts cleanly onto real mounts with terminal dots; never float disconnected arrows or prose boxes over the cutaway.

### C. 3D miniature dioramas (Three.js / WebGL)

- **Avoid the "slides in 3D" trap:** standing flat rectangular text cards on a pale empty tabletop defeats the entire purpose of 3D. Turn every concept into **built 3D folded architecture and moving mechanisms** (houses, towers, bridges, viaducts, rails, sliding trams, canals, spinning wheels, shutters) paired with crisp miniature signposts holding **1 to 4 words plus one bold verified number** (zero paragraphs).
- **Subject-derived matte world:** pick a rich, domain-inspired matte palette on a slightly lower-saturation ground running past all four frame edges (no visible horizon, sky void, or tabletop border). Use one angled warm key light, subtle frontal fill, and warm world-tinted soft shadows — never grey shadows or plastic specular shine.
- **Gallery-level density and macro bokeh:** pack surrounding districts in varied clusters of 4 to 7 distinct prop kinds (`150` to `260+` standing pieces in frame, sharing baked/printed textures so scene build stays under `~4 s`). Place oversized blurred foreground foliage or framing props near the open bottom corners of camera corridors to sell miniature macro tilt-shift scale (`24` to `32 deg` FOV, `40` to `48 deg` downward pitch).
- **Full-bleed Cinema HUD:** do not cover a 3D diorama with a permanent top header scrim or opaque bottom caption slab. Use:
  1. a warm opening title plaque that fades completely away after `~4 s`;
  2. a compact, auto-sized translucent floating subtitle pill centered near the bottom edge that disappears during silence (leaving bottom-left and bottom-right open for blurred foreground framing);
  3. a compact top-right floating term card that auto-sizes to fit 1 to 4 lines without truncating definitions.
- **Smooth camera choreography:** glide between districts with continuous velocity curves (`checkContinuity`), refit the directional shadow frustum to the camera target every frame, and hide delayed reveal props (`visible = false`) until their cue fires so flat folded shapes never sit visibly on neighboring plazas in earlier beats.

## 4. Visual critic checklist (before full encode)

Hand the 6 to 8 rendered `1920x1080` key-beat stills per scene to an independent reviewer (a fresh subagent or human who did not write the scene) and reject any scene with these high-frequency defects:

1. **Slides-in-3D / empty background:** sparse flat text cards on blank ground instead of dense visual storytelling.
2. **Early spoiler geometry:** unrevealed pop-ups or banners lying flat on the floor before their spoken cue.
3. **Occluded numbers or labels:** chimney smoke, drifting particles, foreground bokeh, fences, or moving props slicing across key numbers or signage.
4. **Clipped edges or HUD collisions:** signage sliced off at the left/right viewport edge, titles overlapping corner maps, puppets sitting behind subtitle pills, or floating term definitions truncated mid-sentence.
5. **Redundant or mismatched copy:** duplicate signs stating the same label twice in one cluster, or on-screen units contradicting narration (for example displaying `STEPS` while the narrator says `ADDITIONS`).
6. **Cross-scene drift:** mismatched fonts, stroke weights, or host sizes caused by bypassing the single shared unit visual kit.
