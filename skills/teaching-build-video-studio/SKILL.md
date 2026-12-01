---
name: teaching-build-video-studio
description: Scaffold, audit, voice, animate, and render repeatable programmatic explainer videos with word-timestamp cue sync, pluggable visual styles, visual QA gates, chaptered master stitching, and local byte-range review hosting. Use when building or auditing a video studio pipeline, syncing scenes to TTS word timings, configuring multi-style rendering, or stitching review cuts.
---

# Build Video Studio

Build and operate a repeatable programmatic explainer-video studio. Keep brand identity in project config, sync every visual beat to spoken word timings, inspect stills before full encoding, and ship chaptered master cuts with a local byte-range preview server.

## Invariants that govern every command

- **Brand belongs to the user, never the skill.** Read or create the project's own `brand.json` and `styles/registry.json` for palette, typography, host format, and HUD framing. Never impose a fixed house theme.
- **Dry-run before spending credits.** Voice synthesis defaults to a dry-run character and cost report. Paid TTS calls require explicit authorization, content-addressed SHA-256 caching, and a pre-call `.attempt` guard against double billing.
- **Sync visuals to spoken words, never hardcoded timestamps.** Resolve every scene cue against `timing.json` word alignments checked by `cue_audit.mjs`.
- **Visual QA gate before full encode.** Render 6 to 8 key-beat stills per scene, inspect every still visually, and pass an independent visual critic check before committing CPU or GPU time to full video encodes.
- **Never report a studio healthy from `cue_audit.mjs` alone.** The script checks timing JSON structure, variant keys, timestamp monotonicity, word-cue resolution, semantic slugs, and lexicon flags. Report script checks and visual or audio verification separately, and name what you did not check.

## Setup

Resolve `<skill-dir>` to the base directory the runtime reports for this skill. When the runtime reports none, use `.claude/skills/teaching-build-video-studio/` or `.agents/skills/teaching-build-video-studio/`. Keep cwd at the user's project.

Run the cue checker with Node.js 18 or newer and zero dependencies:

```bash
node <skill-dir>/scripts/cue_audit.mjs <dir-or-file>
```

Accepts `--json`, `--fail-on {error,warning,info,never}`, `--lexicon <path>`, and `--self-test`. Exit `0` passes, exit `1` means findings at or above the threshold, and exit `2` means the tool could not run. If Node is absent, report the gap and stop; do not substitute guesswork for `cue_audit.mjs`.

## Commands

| Command | Purpose | Writes files? | Reference |
| --- | --- | --- | --- |
| `audit [target]` | Run `cue_audit.mjs` and inspect studio config, cache hygiene, and QA readiness. Change nothing | no | [reference/audit.md](reference/audit.md) |
| `init [dir]` | Scaffold a brand-agnostic studio layout tailored to the owner's brand, TTS provider, and styles | yes | [reference/init.md](reference/init.md) |
| `voice <unit>` | Plan or run diff-cached TTS synthesis, word-timing extraction, and `-16 LUFS` normalization | dry-run: no; execute: yes | [reference/voice.md](reference/voice.md) |
| `animate <unit>` | Build one shared unit kit, direct word-synced modular scenes, and pass stills plus critic QA | yes | [reference/animate.md](reference/animate.md) |
| `render <unit>` | Run multi-core/chunked encodes, BT.709 color calibration, 4x4 QA grids, Master stitch, and preview server | yes | [reference/render.md](reference/render.md) |

Routing:

- **Explicit command:** load its single playbook under `reference/` and follow it.
- **Bare target (directory or file), no command:** run `audit` (read-only). Change nothing, then offer the matching next command (`init`, `voice`, `animate`, or `render`).
- **No command and no target:** ask which command the user wants and on what path or unit.
- Never apply edits during `audit`, even when a fix looks obvious.

## Boundaries

- **Evidence-backed topic research:** belongs to `teaching-research-topic`.
- **Lesson script writing and cold review:** belongs to `teaching-write-lessons`.
- **One-off diagrams or HTML sketches for conversation:** belongs to `show-me`.
- **Code and prose slop auditing:** belongs to `anti-slop`.

## Reference material

| File | What it is |
| --- | --- |
| [reference/motion-and-characters.md](reference/motion-and-characters.md) | Pure-function timing, 2D SVG & 3D layered character rigs, 2D/isometric/3D diorama craft, and visual critic checklist |
| [reference/references.md](reference/references.md) | Curated open-source engines and style kits (Remotion, `xikhar/papercraft`, `wheresryan22/anatomy`, Three.js/Playwright, FFmpeg, TTS, Tailscale Serve) with pin-by-SHA & BYO-brand rules |
| [reference/styles-portfolio.md](reference/styles-portfolio.md) | Declarative `styles/registry.json` routing, hybrid `In code` fallback, and pinned upstream kits |
| [reference/templates.md](reference/templates.md) | Brand-agnostic starter JSON schemas for config, brand, styles, lexicon, timing, and cues |
| `scripts/cue_audit.mjs` | Deterministic timing, cue, and lexicon checker. Node 18+ stdlib only |
