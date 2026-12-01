# render

**Writes files?** Yes. Writes rendered scene MP4s, 4x4 QA contact sheets, stitched Model A+ master cuts, subtitles, chapter manifests, and static preview files under `out/`.

Encode approved scenes deterministically across 2D vector and 3D WebGL pipelines, verify every output frame and audio level, stitch a chaptered Master Video, and host a local RFC 7233 byte-range review hub.

## Pre-flight gate

Before running full encodes:

1. Run `node <skill-dir>/scripts/cue_audit.mjs --lexicon <studio-root>/voice/lexicon.json units/<slug>` and confirm zero errors.
2. Confirm the 6 to 8 key-beat stills and independent visual critic gate in [animate.md](animate.md) passed for every scene being rendered.

## Procedure

### 1. Render modular scenes by engine

Check the current installed tool versions and flags in the target project before invoking renderers. Apply the engineering invariants matching the unit's active style(s):

#### A. 2D Vector / React SVG / Remotion pipelines

- **Unit-scoped bundling:** generate entrypoints importing only the active unit's `script.json`, timing files, and scenes. Never bundle every unit or audio asset in the studio on every render.
- **Disk-cached bundles:** cache compiled bundles keyed by `SHA-256(engine_files + unit_files + mode)` where `mode` distinguishes `stills` from `video`. Skip copying or linking `.mp3` files during `--stills` runs.
- **Incremental `sourceHash` skipping:** record per-lesson source hashes, codec probes, and decode status in `render-manifest.json` so unchanged scenes skip re-encoding unless `--force` is passed.
- **Fast defaults:** render at `1920x1080`, `24 fps` by default; provide a `--draft` mode (`veryfast` x264 preset and optional heavy SVG filter bypass) for iteration and parallel still capture across CPU cores.
- **Offline browser binary discovery:** check local caches (project headless-shell cache, Playwright cache, and system Chrome/Chromium paths) before attempting a managed browser download so offline or sandboxed environments start without network hangs.

#### B. 3D WebGL / Playwright / WebCodecs pipelines

- **One isolated browser process per worker:** spawn a dedicated headless Chromium process per concurrent worker slot. Never run multiple WebCodecs `VideoEncoder` tabs inside one shared Chromium browser process; shared GPU/Media processes contend and starve frames.
- **Sandboxed Linux compatibility:** create writable temp directories for `XDG_CONFIG_HOME` and `XDG_CACHE_HOME` in the Chromium launch environment, and pass software WebGL fallback flags (ANGLE/SwiftShader) when no hardware GPU is available.
- **Deterministic frame-range sharding (`--chunks N`):** split a scene's `totalFrames` into contiguous `{ startFrame, frameCount }` ranges across workers. Each worker deterministically fast-forwards simulation/physics state to `startFrame`, encodes its frame slice via WebCodecs to raw Annex B H.264, and streams ordered chunks to a localhost loopback server with an ephemeral per-run token.
- **8-patch sRGB BT.709 color calibration:** prepend calibration frame `0` displaying 8 known sRGB patches (three neutrals plus red, green, blue, yellow, cyan) to every WebCodecs chunk. Probe frame `0` with FFmpeg across `(pc, tv) x (bt709, bt601)` conversions to find the lowest mean RGB error:
  - Fail the chunk if best calibration error exceeds `10.0`.
  - Run a raw Annex B decode check (`ffmpeg -v error -f h264 -i <chunk> -f null -`) verifying `1 + frameCount` decoded frames.
  - During final transcode/concat, strip calibration frame `0` (`select=gte(n\,1)`), apply the detected `in_range` and `in_color_matrix`, and tag the output explicitly as `yuv420p` BT.709 `tv` range (`setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv`).
- **Optional synthesized foley mix:** when a 3D scene synthesizes deterministic sound effects (for example subtle mechanical or movement clicks), mix the foley bed at low gain (`-20` to `-22 dB`) underneath narration using `amix=inputs=2:duration=first:normalize=0`.

### 2. Verify every rendered clip

For every rendered scene MP4:

1. Generate a **4x4 QA contact sheet** (`out/<unit>/stills/<lesson-slug>-grid.png`) and run a **full FFmpeg decode pass** simultaneously:

   ```bash
   ffmpeg -v error -y -i <clip.mp4> \
     -map 0:v:0 -map 0:a:0? -f null - \
     -map 0:v:0 -vf "select='not(mod(n\,<step>))',scale=480:-1,tile=4x4" -frames:v 1 <grid.png>
   ```

2. Probe the MP4 with `ffprobe` and verify exact frame count (`nb_frames === totalFrames`), resolution (`1920x1080`), codec (`h264`), pixel format (`yuv420p`), and `bt709` color tags.
3. Inspect the 4x4 contact sheet visually for dropped frames, color shifts, or frozen motion.

### 3. Stitch Model A+ Master Video and companions

Keep each modular 1.5 to 2.5 minute scene intact for clips and chapter embeds, and package the unit into Model A+ deliverables under `out/<unit>/video/`:

1. **Split tracks cleanly:** separate conceptual main-path scenes from practitioner `In code` scenes (flagged via `in_code: true` or `in-code` slug).
2. **Render branded chapter bumpers:** between main scenes (`idx >= 1`, never before scene `0`), generate a short (`~1.5s`) silent-audio chapter bumper (`PART 02 / 05` + wrapped title) reading background, ink, accent, and font paths from `brand.json`. Measure each bumper's actual `ffprobe` duration.
3. **Concatenate and normalize audio:** concat scenes and bumpers into `<slug>-master.mp4` (`1920x1080`, `24 fps`, `yuv420p`, `+faststart`). Measure integrated loudness via FFmpeg `ebur128`; if off `-16.0 LUFS` by more than `0.1 dB`, stream-copy video (`-c:v copy`, zero video re-encode) while applying linear gain + true-peak limiter (`alimiter=limit=0.841`) to hit `-16 LUFS`. Run a full decode check on the final file.
4. **Emit synced subtitles and manifests:**
   - `<slug>-master.srt` (and optional `.vtt`): merge per-scene subtitles shifted by each scene's exact post-bumper `content_start_sec`.
   - `<slug>-chapters.json` and YouTube-ready `00:00` `<slug>-chapters.txt`.
   - `<slug>-in-code.mp4` and `.srt` (copied if one `In code` lesson, stitched if two or more).
   - `social-clips.json`: manifest of modular clips with durations and native short-form fit flags (for example `<= 140s`).

### 4. Host local byte-range review preview

Build a static Watch-first preview directory (`out/preview/`) linking the Master Video, chapter jump links, captions, modular clips, and 4x4 QA grids.

Serve `out/preview/` with an HTTP/1.1 static server implementing **RFC 7233 `206 Partial Content`**:

- Advertise `Accept-Ranges: bytes` on `GET` and `HEAD`.
- Support single byte ranges (`bytes=start-end`, `bytes=start-`, `bytes=-suffix`) and `multipart/byteranges`; return `416 Range Not Satisfiable` with `Content-Range: bytes */<size>` on invalid or out-of-bounds ranges.
- Send `Cache-Control: no-store` plus `ETag` / `Last-Modified` so re-renders show immediately without stale browser cache.
- Reject path traversal (`..`, NUL bytes, backslashes, or symlinks escaping explicitly allowed output roots) with `403 Forbidden`.
- Bind to `127.0.0.1` by default. Expose over LAN or private mesh HTTPS (such as `tailscale serve --bg --https=<port>`) only when the owner asks to review from another device. Keep preview servers separate from production deployment targets.

### 5. Verification

Report machine checks and visual checks separately:

- **Automated checks:** `cue_audit.mjs`, per-chunk calibration errors (`< 10.0`), `ffprobe` frame counts and BT.709 tags, full FFmpeg decode passes, and measured Master loudness (`I LUFS` and `TP dBFS`).
- **Visual/manual checks:** inspected 4x4 QA grids and whether the owner has reviewed the local preview cut.
- **Not checked:** name any skipped clip, uninspected grid, or audio playback test not yet performed.
