# Open-Source Engines and Style References

**Writes files?** Reference only (read-only). Consult during [init.md](init.md), [styles-portfolio.md](styles-portfolio.md), and [animate.md](animate.md) when selecting engines, open-source style kits, TTS adapters, or preview tooling.

Use these proven open-source tools and kits as **technical building blocks and visual-craft references**. Never copy another project's brand palette, mascots, series name, or sample scripts — always apply the owner's `brand.json` and derive world metaphors from the topic itself.

Verify each tool's current documentation, API surface, and license in the target project before installing or pinning it.

## 1. Visual rendering engines and open-source style kits

| Category | Reference / Project | License (verify upstream) | Best for | Key integration notes |
| --- | --- | --- | --- | --- |
| **2D React/SVG motion** | [Remotion](https://github.com/remotion-dev/remotion) | Check upstream license | Crisp 2D diagrams, animated charts, tables, typography, and `In code` terminal/code walkthroughs | Scope webpack/bundler entrypoints per unit, cache bundles on disk, default to `24 fps`, discover local headless Chromium offline, and drive every transform purely from `frame / fps` and `timing.json`. |
| **3D pop-up cardstock dioramas** | [`xikhar/papercraft`](https://github.com/xikhar/papercraft) | MIT | Tactile 3D miniature worlds explaining spatial systems, memory/cache hierarchies, routing, queues, and multi-stage pipelines | Study upstream `SKILL.md` (12 papercraft craft laws), `references/`, and gallery stills before building scenes. Use `FlapSpring` crease hinges, `paper-life.js` ambient motion, PCSS colored shadows, tilt-shift macro DOF, and a full-bleed floating cinema HUD. Capture via headless Playwright + WebCodecs H.264 Annex B with isolated per-worker browsers, `--chunks` sharding, and 8-patch BT.709 color calibration. |
| **Isometric technical cutaways** | [`wheresryan22/anatomy`](https://github.com/wheresryan22/anatomy) | MIT | Precision isometric hardware cutaways, exploded mechanical/silicon assemblies, memory banks, and architecture teardowns | Pure zero-dependency ESM SVG kit (`iso-kit`, `lathe`, `tube`, geometric `audit`). Bundles cleanly inside Remotion or standalone SVG renderers with zero WebGL cost. Drive every slide, explode, and focal highlight purely from `(t, cue)` — never browser `requestAnimationFrame` — and adapt its palette tokens to `brand.json`. |
| **3D WebGL core & capture** | [Three.js](https://github.com/mrdoob/three.js) + [Playwright](https://github.com/microsoft/playwright) | MIT / Apache-2.0 | Any custom 3D WebGL2 visual style rendered headlessly on Linux or macOS | Vendor Three.js locally for offline deterministic builds. On CPU-only Linux hosts, pass ANGLE/SwiftShader WebGL2 flags, set writable tmpdir `XDG_CONFIG_HOME` / `XDG_CACHE_HOME`, and spawn one Chromium instance per worker to avoid WebCodecs encoder starvation. |

### Pinning upstream kits safely

Whenever a style in `styles/registry.json` vendors files or skills from an external repository (such as `xikhar/papercraft` or `wheresryan22/anatomy`):

1. Pin the exact `repo`, `branch`, and 40-character `commit` SHA in `styles/<id>/style.json`.
2. Copy the upstream `LICENSE` file into `styles/<id>/upstream/LICENSE` and keep upstream copyright notices intact.
3. Record `sync_map` and per-file `SHA-256` checksums in `style.json` so builds run 100% offline and a validator detects accidental drift.
4. Keep the studio's own `styles/<id>/BRIEF.md` focused on how that upstream idiom adapts to the owner's `brand.json`, safe zones, and `timing.json` contract.

## 2. Voice synthesis and word-timestamp alignment

Choose any provider that satisfies the adapter contract in [voice.md](voice.md) (outputs audio + word-level `[start, end]` intervals in `timing.json`):

| Option | Type | Strengths | Alignment & setup notes |
| --- | --- | --- | --- |
| **ElevenLabs** (TTS `with-timestamps` / multi-speaker dialogue APIs) | Cloud API | Expressive solo or multi-speaker dialogue with native character-level timestamps | Group aligned word-character spans into `[start, end]` word timings. Enforce dry-run character budgeting, SHA-256 per-chunk caching, `.attempt` double-spend guards, and a pronunciation lexicon. |
| **OpenAI TTS** | Cloud API | Fast, simple single-voice narration | Pair with word-level timestamp alignment (e.g., Whisper-based forced alignment) to emit `timing.json`. |
| **Kokoro** / **Piper** | Local open-weights | Zero per-character API cost, offline friendly | Synthesize WAV/MP3 locally and run a local forced aligner (such as `whisper.cpp`, `faster-whisper`, or Gentle/MFA) to generate `timing.json` word intervals. |

Always inspect current official provider documentation before writing or updating an adapter — endpoint paths and voice/model IDs evolve over time.

## 3. Video assembly, loudness, and private review hosting

- **[FFmpeg / ffprobe](https://ffmpeg.org):** standard backbone for BT.709 H.264/AAC transcoding, 8-patch color calibration probes, `ebur128` `-16 LUFS` loudness normalization + true-peak limiting, Model A+ chaptered Master stitching, 4x4 QA contact sheets, and full decode verification.
- **Local RFC 7233 `206 Partial Content` preview server:** build with Python or Node standard library (zero runtime dependencies) bound to `127.0.0.1` so any HTML5 `<video>` player scrubs smoothly during review.
- **[Tailscale Serve](https://tailscale.com/kb/1242/tailscale-serve) (optional):** wraps the local `127.0.0.1:<port>` preview server in private tailnet HTTPS so the owner can watch full-resolution review cuts on a phone, tablet, or laptop without exposing unpublished videos publicly.

## 4. Bring-your-own-brand rule

Treat every reference above as a **craft engine**, never a visual template to clone:

- Read `brand.json` for palette, fonts, speaker cast, and HUD framing.
- When using a 3D or cutaway reference kit, derive the color palette, props, and architectural metaphors from the **topic being taught**, not from the kit's example gallery or another studio's episodes.
- Keep studio-specific prompts, character rigs, and logos inside the user's project repository, never inside reusable skills.
