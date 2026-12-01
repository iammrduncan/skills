# init

**Writes files?** Yes. Creates the studio scaffold in the target directory. Never overwrites an existing `brand.json` unless the user explicitly asks to replace it.

Scaffold a portable, brand-agnostic explainer-video studio configured for the owner's own visual identity, TTS provider, and rendering engine(s).

## Procedure

### 1. Inspect the target directory

Check whether `studio.config.json`, `brand.json`, or `styles/registry.json` already exist in the target directory.

- If `brand.json` already exists, stop and report its path. Do not overwrite owner brand tokens without explicit confirmation.
- Preserve any existing unit files, voice caches, or git history.

### 2. Collect owner decisions before writing

Brand belongs to the owner, never this skill. Ask the user for any missing choice below rather than inventing a house theme:

1. **Series or project identity:** studio title, default output resolution and frame rate (default `1920x1080`, `24 fps`).
2. **Visual palette:** canvas/background hex, primary ink hex, muted ink hex, accent hex, and optional signal colors for callouts.
3. **Typography:** display font, body font, and monospace font names or local font paths.
4. **Host format:** solo narrator, multi-host dialogue, or faceless diagram-only presentation.
5. **HUD framing:** structured bottom caption band for 2D vector explainers, full-bleed floating captions for 3D dioramas, or both.
6. **TTS provider:** cloud API with word/character timestamps (such as ElevenLabs or OpenAI TTS) or local open-source TTS (such as Kokoro or Piper paired with forced alignment). See [references.md](references.md).
7. **Initial visual style(s):** choose one default style and any optional secondary styles (see [references.md](references.md) for proven open-source engines and MIT style kits such as Remotion, `xikhar/papercraft`, and `wheresryan22/anatomy`, and [motion-and-characters.md](motion-and-characters.md) for character rig and visual craft patterns).

### 3. Write the studio layout

Create the following directory tree using [templates.md](templates.md) filled with the owner's answers:

```text
<studio-root>/
├── studio.config.json         # video geometry, fps, loudness target (-16 LUFS), TTS & preview settings
├── brand.json                 # owner-defined palette, fonts, cast, and HUD preferences
├── styles/
│   ├── registry.json          # declarative style portfolio and default_style routing
│   └── <default-style>/
│       ├── style.json         # engine, scene directory/extension, renderer entrypoint, optional fallback
│       └── BRIEF.md           # visual idiom, safe zone, and cue contract referencing brand.json
├── voice/
│   ├── lexicon.json           # pronunciation aliases with ear-check confirm flags
│   └── cache/                 # gitignored content-addressed TTS chunks and .attempt guards
├── units/                     # one folder per unit (<slug>/script.json, voice/, lib/, scenes/)
└── out/                       # gitignored renders, stills, QA grids, master cuts, and preview/
```

See [styles-portfolio.md](styles-portfolio.md) when registering multiple styles or pinning third-party open-source style kits.

### 4. Protect secrets and build artifacts

Add entries to `.gitignore` (creating it if absent) so credentials and heavy media stay out of version control:

- `.env`
- `out/`
- `voice/cache/`

Read provider API keys from environment variables or a local `.env` file. Never write keys into `studio.config.json`, `brand.json`, or logs.

### 5. Verify the scaffold

Run the deterministic checker over the new directory (requires Node.js 18+):

```bash
node <skill-dir>/scripts/cue_audit.mjs <studio-root>
```

Confirm exit `0` (lexicon parses cleanly and carries zero unexpected errors). Report every created path and list the remaining manual steps: dropping font files in place (if using local fonts), configuring TTS credentials in `.env`, and creating the first unit under `units/<slug>/`.
