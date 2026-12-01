# Starter Templates

**Writes files?** Reference only (read-only). Used by [init.md](init.md), [voice.md](voice.md), and [animate.md](animate.md).

Replace every `<your-...>` placeholder with the owner's own brand, fonts, voices, and paths. Never ship unedited placeholder values into production renders.

## `studio.config.json`

```json
{
  "schema_version": 1,
  "video": {
    "width": 1920,
    "height": 1080,
    "fps": 24,
    "bumper_sec": 1.5,
    "target_lufs": -16.0,
    "color_space": "bt709"
  },
  "voice": {
    "provider": "<your-tts-provider>",
    "lexicon_path": "voice/lexicon.json",
    "cache_dir": "voice/cache",
    "lead_sec": 0.8,
    "tail_sec": 2.0,
    "chunk_char_limit": 1800
  },
  "preview": {
    "host": "127.0.0.1",
    "port": 8420,
    "dir": "out/preview"
  }
}
```

## `brand.json`

```json
{
  "brand_name": "<your-brand-or-series-name>",
  "palette": {
    "canvas": "<#hex-background>",
    "ink": "<#hex-primary-text>",
    "muted": "<#hex-secondary-text>",
    "accent": "<#hex-primary-accent>",
    "signal_ok": "<#hex-positive-signal>",
    "signal_warn": "<#hex-warning-signal>"
  },
  "typography": {
    "display": "<your-display-font-family-or-path>",
    "body": "<your-body-font-family-or-path>",
    "mono": "<your-monospace-font-family-or-path>"
  },
  "hosts": {
    "mode": "<solo|dialogue|faceless>",
    "cast": [
      {
        "id": "narrator",
        "label": "<your-host-name>",
        "voice_env_var": "STUDIO_VOICE_NARRATOR_ID"
      }
    ]
  },
  "hud": {
    "2d_caption_band_ratio": 0.16,
    "3d_caption_style": "floating"
  }
}
```

## `styles/registry.json`

```json
{
  "default_style": "vector-2d",
  "styles": {
    "vector-2d": {
      "name": "<your-2d-style-name>",
      "engine": "react-svg-remotion",
      "scene_dir": "scenes",
      "scene_ext": ".jsx",
      "renderer": "studio/render-2d.mjs",
      "brief": "styles/vector-2d/BRIEF.md",
      "hud_mode": "band",
      "in_code_fallback_style": null
    },
    "diorama-3d": {
      "name": "<your-3d-style-name>",
      "engine": "threejs-playwright-webcodecs",
      "scene_dir": "diorama",
      "scene_ext": ".js",
      "renderer": "studio/render-3d.mjs",
      "brief": "styles/diorama-3d/BRIEF.md",
      "hud_mode": "floating",
      "in_code_fallback_style": "vector-2d"
    }
  }
}
```

## `voice/lexicon.json`

```json
{
  "aliases": [
    {
      "written": "API",
      "say": "ay pee eye",
      "note": "Spell out as three syllables"
    },
    {
      "written": "SIMD",
      "say": "sim dee",
      "confirm": true,
      "note": "Listen to first synthesis sample and remove confirm once verified"
    }
  ]
}
```

## `units/<unit-slug>/voice/<lesson-slug>.timing.json`

```json
{
  "variant": "hash-ring-routing",
  "title": "How a hash ring routes keys",
  "duration": 6.4,
  "lines": [
    {
      "who": "narrator",
      "text": "The API hashes each key onto a ring.",
      "start": 0.8,
      "end": 3.5,
      "words": [
        [0.80, 0.95],
        [0.96, 1.12],
        [1.13, 1.28],
        [1.29, 1.48],
        [1.52, 1.88],
        [1.90, 2.15],
        [2.16, 2.42],
        [2.44, 2.68],
        [2.70, 2.82],
        [2.84, 3.40]
      ]
    }
  ]
}
```

Note: `"API"` expands via `voice/lexicon.json` to `"ay pee eye"` (3 spoken tokens), so the 8 written words map cleanly onto the 10 aligned entries in `words[]`.

## `units/<unit-slug>/cues.json` (optional declarative manifest)

```json
{
  "variant": "hash-ring-routing",
  "cues": [
    { "line": 0, "word": "hashes", "nth": 0 },
    { "line": 0, "word": "ring", "nth": 0 }
  ]
}
```
