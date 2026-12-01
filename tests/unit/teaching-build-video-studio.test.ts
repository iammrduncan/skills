/**
 * Unit tests for skills/teaching-build-video-studio/scripts/cue_audit.mjs.
 *
 *   npm run test:unit
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  RULES,
  auditTarget,
  checkCuesManifest,
  checkLexiconFile,
  checkSceneCues,
  checkTimingFile,
  createWordMatcher,
  extractSceneCues,
  parseArgs,
  selfTest,
} from "../../skills/teaching-build-video-studio/scripts/cue_audit.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const SKILL = path.join(REPO, "skills", "teaching-build-video-studio");
const SCRIPT = path.join(SKILL, "scripts", "cue_audit.mjs");
const EVAL_FIXTURES = path.join(REPO, "tests", "eval", "suites", "teaching-build-video-studio", "fixtures");

function tree(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "bvs-test-"));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf-8");
  }
  return root;
}

describe("cue_audit rules fire and stay quiet", () => {
  it("invalid-timing-json fires on broken JSON or missing schema fields, and passes valid timing", () => {
    for (const bad of ["{ broken", "[]", JSON.stringify({ variant: "a", duration: 0, lines: [] }), JSON.stringify({ variant: "a", duration: 3 })]) {
      const res = checkTimingFile("voice/demo-intro.timing.json", bad);
      assert.ok(res.findings.some((f) => f.rule === "invalid-timing-json" && f.severity === "error"), bad);
    }
    const clean = checkTimingFile(
      "voice/demo-intro.timing.json",
      JSON.stringify({ variant: "demo-intro", duration: 3.0, lines: [{ text: "hello", words: [[0.2, 0.6]] }] }),
    );
    assert.deepEqual(clean.findings, []);
  });

  it("variant-key-mismatch fires when variant differs or is missing, and passes when matching stem", () => {
    const wrong = checkTimingFile(
      "voice/hash-ring.timing.json",
      JSON.stringify({ variant: "cache-eviction", duration: 2.0, lines: [] }),
    );
    const missing = checkTimingFile(
      "voice/hash-ring.timing.json",
      JSON.stringify({ duration: 2.0, lines: [] }),
    );
    assert.ok(wrong.findings.some((f) => f.rule === "variant-key-mismatch" && f.severity === "error"));
    assert.ok(missing.findings.some((f) => f.rule === "variant-key-mismatch" && f.severity === "error"));

    const clean = checkTimingFile(
      "voice/hash-ring.timing.json",
      JSON.stringify({ variant: "hash-ring", duration: 2.0, lines: [] }),
    );
    assert.deepEqual(clean.findings, []);
  });

  it("non-monotonic-words catches backward starts, inverted intervals, and over-duration timestamps", () => {
    const backward = checkTimingFile(
      "voice/flow.timing.json",
      JSON.stringify({ variant: "flow", duration: 4.0, lines: [{ text: "one two", words: [[1.4, 1.8], [1.1, 1.3]] }] }),
    );
    const inverted = checkTimingFile(
      "voice/flow.timing.json",
      JSON.stringify({ variant: "flow", duration: 4.0, lines: [{ text: "one", words: [[1.5, 1.2]] }] }),
    );
    const overDuration = checkTimingFile(
      "voice/flow.timing.json",
      JSON.stringify({ variant: "flow", duration: 2.0, lines: [{ text: "one", words: [[0.5, 3.2]] }] }),
    );
    const crossLineBackward = checkTimingFile(
      "voice/flow.timing.json",
      JSON.stringify({
        variant: "flow",
        duration: 5.0,
        lines: [
          { text: "first", words: [[2.0, 2.5]] },
          { text: "second", words: [[1.5, 1.9]] },
        ],
      }),
    );
    for (const res of [backward, inverted, overDuration, crossLineBackward]) {
      assert.ok(res.findings.some((f) => f.rule === "non-monotonic-words" && f.severity === "error"));
    }

    const clean = checkTimingFile(
      "voice/flow.timing.json",
      JSON.stringify({
        variant: "flow",
        duration: 3.0,
        lines: [
          { text: "first", words: [[0.5, 1.0]] },
          { text: "second", words: [[1.0, 3.8]] }, // within duration + 1.0 tolerance
        ],
      }),
    );
    assert.deepEqual(clean.findings, []);
  });

  it("missing-word-timings warns on spoken lines lacking words[] and ignores silent beats", () => {
    const missing = checkTimingFile(
      "voice/intro.timing.json",
      JSON.stringify({ variant: "intro", duration: 3.0, lines: [{ text: "Speak this line.", words: [] }] }),
    );
    assert.ok(missing.findings.some((f) => f.rule === "missing-word-timings" && f.severity === "warning"));

    const silentBeat = checkTimingFile(
      "voice/intro.timing.json",
      JSON.stringify({
        variant: "intro",
        duration: 3.0,
        lines: [
          { beat: "intro", text: "", words: [] },
          { text: "Done.", words: [[0.5, 0.9]] },
        ],
      }),
    );
    assert.deepEqual(silentBeat.findings, []);
  });

  it("unresolved-cue-word catches missing words, out-of-bounds lines, and bad nth across cue call styles", () => {
    const timing = {
      variant: "intro",
      duration: 4.0,
      lines: [
        { beat: "intro", text: "", words: [] },
        {
          text: "It's a ring that routes ring keys.",
          words: [[0.2, 0.4], [0.4, 0.5], [0.5, 0.8], [0.8, 1.0], [1.0, 1.3], [1.3, 1.6], [1.6, 2.0]],
        },
      ],
    };
    const badScene = [
      "// cue(0, 'commentedOutWord')",
      "/* wordTime(timing, 9, 'alsoCommented') */",
      'const a = cue(0, "ring");',
      'const b = cue(0, "ring", 1);',
      'const c = cue(0, "It\'s");',
      'const d = wordTime(timing, 0, "routes");',
      'const e = C.word(0, "keys", 0.5, 0);',
      'const f = W(0, "missing");',
      'const g = cue(4, "ring");',
      'const h = cue(0, "ring", 2);',
    ].join("\n");

    const res = checkSceneCues("scenes/intro.jsx", badScene, timing);
    assert.equal(res.totalCues, 8);
    assert.equal(res.findings.length, 3);
    assert.ok(res.findings.every((f) => f.rule === "unresolved-cue-word" && f.severity === "error"));

    const cleanScene = 'const a = cue(0, "ring"); const b = wordTime(timing, 0, "routes"); const c = C.word(0, "ring", 0.4, 1);';
    assert.deepEqual(checkSceneCues("scenes/intro.jsx", cleanScene, timing).findings, []);
  });

  it("supports lexicon alias expansion, inline IPA aliases, and spoken-form transcript fallback", () => {
    const lexicon = {
      aliases: [
        { written: "API", say: "ay pee eye" },
        { written: "tokenizer", say: "/toʊkənaɪzɚ/", inline: true },
      ],
    };
    const matcher = createWordMatcher(lexicon);
    const words = matcher.writtenWords("The API tokenizer routes keys.");
    // The(0), API(1..3), tokenizer(4, inline=1 slot), routes(5), keys(6)
    assert.deepEqual(
      words.map((w) => [w.text, w.k]),
      [["The", 0], ["API", 1], ["tokenizer", 4], ["routes", 5], ["keys", 6]],
    );

    const timingWritten = {
      variant: "lex",
      duration: 4.0,
      lines: [
        {
          text: "The API tokenizer routes keys.",
          words: [[0.1, 0.2], [0.2, 0.3], [0.3, 0.4], [0.4, 0.5], [0.5, 0.8], [0.8, 1.1], [1.1, 1.4]],
        },
      ],
    };
    assert.deepEqual(checkSceneCues("scenes/lex.jsx", 'cue(0, "keys");', timingWritten, lexicon).findings, []);

    // Truncated words[] (only 5 timings instead of 7) fails once API expansion shifts "keys" to index 6.
    const truncated = {
      variant: "lex",
      duration: 4.0,
      lines: [{ text: "The API tokenizer routes keys.", words: [[0.1, 0.2], [0.2, 0.3], [0.3, 0.4], [0.4, 0.5], [0.5, 0.8]] }],
    };
    assert.equal(checkSceneCues("scenes/lex.jsx", 'cue(0, "keys");', truncated, lexicon).findings.length, 1);

    // Spoken-form line text still resolves a written-form cue via lexicon alias.
    const timingSpoken = {
      variant: "lex",
      duration: 4.0,
      lines: [{ text: "The ay pee eye routes keys.", words: [[0.1, 0.2], [0.2, 0.3], [0.3, 0.4], [0.4, 0.5], [0.5, 0.8], [0.8, 1.1]] }],
    };
    assert.deepEqual(checkSceneCues("scenes/lex.jsx", 'cue(0, "API");', timingSpoken, lexicon).findings, []);
  });

  it("checks declarative cues.json manifests", () => {
    const timing = {
      variant: "intro",
      duration: 3.0,
      lines: [{ text: "Packets cross the bus.", words: [[0.1, 0.3], [0.3, 0.5], [0.5, 0.7], [0.7, 1.0]] }],
    };
    const byStem = new Map([["intro", timing]]);
    const good = checkCuesManifest("cues.json", JSON.stringify({ variant: "intro", cues: [{ line: 0, word: "bus" }] }), byStem);
    assert.deepEqual(good.findings, []);
    const bad = checkCuesManifest("cues.json", JSON.stringify({ scenes: { intro: [{ line: 0, word: "queue" }] } }), byStem);
    assert.equal(bad.findings.length, 1);
    assert.equal(bad.findings[0]?.rule, "unresolved-cue-word");
  });

  it("unconfirmed-lexicon-entry warns on confirm: true and stays quiet once cleared", () => {
    const unconfirmed = checkLexiconFile(
      "voice/lexicon.json",
      JSON.stringify({ aliases: [{ written: "SIMD", say: "sim dee", confirm: true }] }),
    );
    assert.ok(unconfirmed.findings.some((f) => f.rule === "unconfirmed-lexicon-entry" && f.severity === "warning"));

    const confirmed = checkLexiconFile(
      "voice/lexicon.json",
      JSON.stringify({ aliases: [{ written: "SIMD", say: "sim dee" }, { written: "API", say: "ay pee eye", confirm: false }] }),
    );
    assert.deepEqual(confirmed.findings, []);
  });

  it("positional-unit-key warns on positional suffixes and allows semantic slugs with numbers", () => {
    for (const bad of ["topic-m0.timing.json", "demo-m1.timing.json", "intro-ep2.timing.json", "unit-part3.timing.json"]) {
      const res = checkTimingFile(bad, JSON.stringify({ variant: bad.replace(".timing.json", ""), duration: 2.0, lines: [] }));
      assert.ok(res.findings.some((f) => f.rule === "positional-unit-key" && f.severity === "warning"), bad);
    }
    for (const good of ["http2-framing.timing.json", "fp16-quantization.timing.json", "bt709-calibration.timing.json"]) {
      const res = checkTimingFile(good, JSON.stringify({ variant: good.replace(".timing.json", ""), duration: 2.0, lines: [] }));
      assert.deepEqual(res.findings, [], good);
    }
  });

  it("every finding message includes both Do: and Never: clauses", () => {
    const root = tree({
      "voice/topic-m0.timing.json": JSON.stringify({
        variant: "wrong-slug",
        duration: 2.0,
        lines: [
          { text: "one two", words: [[1.0, 1.2], [0.5, 0.8]] },
          { text: "unaligned line", words: [] },
        ],
      }),
      "voice/broken.timing.json": "{ not json",
      "voice/lexicon.json": JSON.stringify({ aliases: [{ written: "SIMD", say: "sim dee", confirm: true }] }),
      "scenes/topic-m0.jsx": 'export const t = cue(0, "nonexistent");\n',
    });
    try {
      const { findings } = auditTarget(root);
      const firedRules = new Set(findings.map((f) => f.rule));
      assert.deepEqual([...firedRules].sort(), Object.keys(RULES).sort());
      for (const f of findings) {
        assert.match(f.message, /\bDo: /, `${f.rule} missing Do: clause`);
        assert.match(f.message, /\bNever: /, `${f.rule} missing Never: clause`);
        assert.ok(f.format().includes(`[${f.rule}]`));
        assert.equal(f.asObject().rule, f.rule);
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("extractSceneCues ignores comments while preserving line numbers", () => {
    const src = [
      "// cue(0, 'ignored')",
      'const url = "https://example.test/a";',
      'const t = cue(0, "ring");',
    ].join("\n");
    const cues = extractSceneCues(src);
    assert.equal(cues.length, 1);
    assert.equal(cues[0]?.line, 3);
    assert.equal(cues[0]?.word, "ring");
  });
});

describe("cue_audit CLI and exit codes", () => {
  it("runs --self-test cleanly via API and CLI", () => {
    assert.deepEqual(selfTest(), []);
    const res = spawnSync(process.execPath, [SCRIPT, "--self-test"], { encoding: "utf-8" });
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, /^ok\b/);
  });

  it("returns exit 0 on healthy fixture and exit 1 on broken fixture", () => {
    const healthy = spawnSync(process.execPath, [SCRIPT, "--json", path.join(EVAL_FIXTURES, "healthy-unit")], {
      encoding: "utf-8",
    });
    assert.equal(healthy.status, 0, healthy.stderr);
    const healthyReport = JSON.parse(healthy.stdout) as { counts: { error: number; warning: number }; checked: { totalCues: number }; findings: unknown[] };
    assert.equal(healthyReport.counts.error, 0);
    assert.equal(healthyReport.counts.warning, 0);
    assert.equal(healthyReport.checked.totalCues, 2);
    assert.deepEqual(healthyReport.findings, []);

    const broken = spawnSync(process.execPath, [SCRIPT, "--json", path.join(EVAL_FIXTURES, "broken-unit")], {
      encoding: "utf-8",
    });
    assert.equal(broken.status, 1, broken.stderr);
    const brokenReport = JSON.parse(broken.stdout) as { findings: { rule: string }[] };
    assert.deepEqual(
      brokenReport.findings.map((f) => f.rule).sort(),
      ["unresolved-cue-word", "variant-key-mismatch"],
    );
  });

  it("honors --fail-on thresholds and --lexicon", () => {
    const root = tree({
      "voice/topic-m0.timing.json": JSON.stringify({ variant: "topic-m0", duration: 2.0, lines: [{ text: "hello", words: [[0.2, 0.6]] }] }),
      "ext-lexicon.json": JSON.stringify({ aliases: [{ written: "GPU", say: "gee pee you", confirm: true }] }),
    });
    try {
      const def = spawnSync(process.execPath, [SCRIPT, "--lexicon", path.join(root, "ext-lexicon.json"), path.join(root, "voice")], {
        encoding: "utf-8",
      });
      assert.equal(def.status, 0, "warnings alone should pass under default --fail-on error");

      const warnFail = spawnSync(
        process.execPath,
        [SCRIPT, "--fail-on", "warning", "--lexicon", path.join(root, "ext-lexicon.json"), path.join(root, "voice")],
        { encoding: "utf-8" },
      );
      assert.equal(warnFail.status, 1, "warnings should fail under --fail-on warning");

      const neverFail = spawnSync(process.execPath, [SCRIPT, "--fail-on", "never", path.join(EVAL_FIXTURES, "broken-unit")], {
        encoding: "utf-8",
      });
      assert.equal(neverFail.status, 0, "--fail-on never must return 0 even on errors");
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("exits 2 on bad CLI arguments or missing target/lexicon", () => {
    assert.throws(() => parseArgs([]), /required/);
    assert.throws(() => parseArgs(["--fail-on", "fatal", "x"]), /invalid choice/);
    assert.throws(() => parseArgs(["--lexicon"]), /nonempty/);

    for (const argv of [[], ["--unknown", "x"], ["--fail-on", "fatal", "x"], ["/nonexistent/path/for-cue-audit"], ["--lexicon", "/nonexistent/lex.json", EVAL_FIXTURES]]) {
      const res = spawnSync(process.execPath, [SCRIPT, ...argv], { encoding: "utf-8" });
      assert.equal(res.status, 2, `expected exit 2 for ${JSON.stringify(argv)}`);
    }
  });

  it("runs direct-entry through paths with spaces and symlinks", (t) => {
    const spaceRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cue audit space "));
    try {
      const copied = path.join(spaceRoot, "cue_audit.mjs");
      fs.copyFileSync(SCRIPT, copied);
      const res = spawnSync(process.execPath, [copied, "--version"], { encoding: "utf-8" });
      assert.equal(res.status, 0, res.stderr);
      assert.match(res.stdout, /^cue_audit\.mjs \d+\.\d+\.\d+/);
    } finally {
      fs.rmSync(spaceRoot, { recursive: true, force: true });
    }

    const linkRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cue-audit-link-"));
    const link = path.join(linkRoot, "cue_audit.mjs");
    try {
      fs.symlinkSync(SCRIPT, link);
    } catch (err) {
      fs.rmSync(linkRoot, { recursive: true, force: true });
      t.skip(`symlinks unavailable: ${String(err)}`);
      return;
    }
    try {
      const res = spawnSync(process.execPath, [link, "--version"], { encoding: "utf-8" });
      assert.equal(res.status, 0, res.stderr);
      assert.match(res.stdout, /^cue_audit\.mjs \d+\.\d+\.\d+/);
    } finally {
      fs.rmSync(linkRoot, { recursive: true, force: true });
    }
  });
});
