# Styles Portfolio (`styles/registry.json`)

**Writes files?** Reference only (read-only). Use [init.md](init.md) to scaffold or add style entries.

A studio grows by adding visual styles without hardcoding renderers into scripts or prompts. Keep all style metadata declarative in `styles/registry.json` so `animate` and `render` resolve engines per unit automatically.

## Portfolio structure

```text
styles/
├── registry.json              # default_style + map of registered styles
├── vector-2d/
│   ├── style.json             # engine, scene_dir, scene_ext, renderer, caps
│   └── BRIEF.md               # visual rules, safe zone, and cue usage (reads brand.json)
├── diorama-3d/
│   ├── style.json             # includes in_code_fallback_style -> "vector-2d"
│   ├── BRIEF.md
│   └── upstream/              # optional pinned open-source kit + vendored LICENSE
└── cutaway-isometric/
    ├── style.json
    └── BRIEF.md
```

The names `vector-2d`, `diorama-3d`, and `cutaway-isometric` are generic examples. Define whatever style IDs, aesthetics, and render engines match the owner's brand. See [references.md](references.md) for proven open-source engines and MIT style kits (such as Remotion, `xikhar/papercraft`, and `wheresryan22/anatomy`) you can pin and adapt to `brand.json`.

## Shared output contract across every style

Every registered style MUST emit the exact same downstream artifacts so subtitle merging, Model A+ stitching, and preview hosting stay renderer-agnostic:

| Contract field | Standard value |
| --- | --- |
| Resolution | `1920x1080` (or `studio.config.json` override) |
| Frame rate | `24 fps` CFR (configurable in `studio.config.json`) |
| Video codec & color | H.264 High (`yuv420p`), BT.709 (`tv` range), `+faststart` |
| Audio | AAC `192k`, `44100 Hz` stereo, normalized to `-16 LUFS` |
| Timing sync | Consumes `units/<slug>/voice/<lesson-slug>.timing.json` + `voice/lexicon.json` |
| QA artifacts | 6 to 8 key-beat 1080p PNG stills before render + 4x4 `*-grid.png` after render |

## Style resolution rules

1. **Explicit CLI override (`--style <id>`)** wins for test renders without editing unit files.
2. **Unit manifest (`units/<slug>/unit.json` or `script.json`)** selects `"style": "<id>"`.
3. **Default fallback** resolves to `styles/registry.json["default_style"]`.
4. **Hybrid `In code` routing:** when a style declares `"in_code_fallback_style": "<fallback-id>"` (common for 3D dioramas or isometric cutaways), main conceptual scenes render in the primary style while practitioner `In code` scenes route to the fallback style's scene directory and renderer.

## Pinning optional third-party open-source kits

If a style builds on an external open-source scene kit (MIT/Apache/BSD), never pull `main` dynamically at render time. Record provenance inside `styles/<id>/style.json`:

- `upstream.repo` and `upstream.branch`
- Exact 40-character `upstream.commit` SHA
- `upstream.license` plus a vendored copy at `styles/<id>/upstream/LICENSE`
- `upstream.sync_map` mapping upstream paths to local vendor paths
- `upstream.checksums` storing `SHA-256` digests for every vendored file

Verify checksums offline before rendering so upstream changes never break builds silently.

## Adding a new style

1. Create `styles/<new-id>/style.json` declaring `engine`, `scene_dir`, `scene_ext`, `renderer`, `hud_mode` (`band` or `floating`), and optional `in_code_fallback_style`.
2. Write `styles/<new-id>/BRIEF.md` explaining the visual grammar, safe zones, and how scenes load tokens from `brand.json` and resolve cues from `timing.json`.
3. Register `<new-id>` in `styles/registry.json`.
4. Add a zero-network smoke check proving the renderer boots, loads `brand.json`, and captures one 1080p still cleanly.
