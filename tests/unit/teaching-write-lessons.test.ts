/**
 * Tests for skills/teaching-write-lessons and scripts/lesson_lint.mjs.
 *
 *   npm run test:unit
 *
 * Every deterministic rule must fire on its defect and stay quiet on clean input.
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
  checkLessonText,
  countWords,
  parseArgs,
  selfTest,
  type Finding,
} from "../../skills/teaching-write-lessons/scripts/lesson_lint.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const SKILL = path.join(REPO, "skills", "teaching-write-lessons");
const LINTER = path.join(SKILL, "scripts", "lesson_lint.mjs");
const FIXTURES = path.join(REPO, "tests", "eval", "suites", "teaching-write-lessons", "fixtures");

const CLEAN_TWO_HOST = [
  "# HTTP Caching",
  "",
  "**Framing question:** An HTTP cache cuts latency from 420 ms to 6 ms, so why not cache every page forever?",
  "",
  "### intro: Fast answers and stale data",
  "",
  "```json",
  '{ "type": "compare", "title": "Origin vs cache", "left": "420 ms", "right": "6 ms" }',
  "```",
  "",
  "> **Host:** Fetching a page from the origin server takes about four hundred milliseconds, while a cache answers in six milliseconds.",
  "> **Partner:** Seventy times faster sounds great. Why not store every response for a full week and take the database off the hook?",
  "> **Host:** Because the moment an item sells out, a week-long cache keeps handing shoppers the old in-stock page.",
  "> **Partner:** So speed alone breaks correctness. We need a rule that tells the cache when a stored copy expires.",
].join("\n");

const CLEAN_SOLO = [
  "# Audio Codecs",
  "",
  "**Framing question:** How does a lossy audio codec shrink a song tenfold without sounding broken?",
  "",
  "### intro: What your ear ignores",
  "",
  "```json",
  '{ "type": "statement", "title": "10 MB/min -> 1 MB/min", "highlight": "1 MB/min" }',
  "```",
  "",
  "> **Narrator:** Raw studio audio takes about ten megabytes per minute, yet a compressed track uses roughly one megabyte.",
  "> **Narrator:** A codec saves that space by dropping quiet tones masked by louder sounds happening at the same instant.",
  "> **Narrator:** You might expect the missing frequencies to leave audible holes, so next we look at how psychoacoustic masking hides them.",
].join("\n");

const rulesOf = (findings: Finding[]): string[] => findings.map((f) => f.rule);
const byRule = (findings: Finding[], rule: string): Finding[] => findings.filter((f) => f.rule === rule);

function runCli(text: string, ...extra: string[]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "teaching-write-lessons-"));
  const file = path.join(dir, "lessons.md");
  fs.writeFileSync(file, text);
  try {
    return spawnSync(process.execPath, [LINTER, ...extra, file], { encoding: "utf-8" });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe("deterministic rules: fires and passes", () => {
  it("missing-framing-question fires when omitted or placeholder and passes with valid blocks", () => {
    const missing = "### intro: Cache basics\n\n> **Narrator:** A cache keeps recent pages in memory.\n";
    const placeholder = "**Framing question:** TBD\n\n### intro: Cache basics\n\n> **Narrator:** Fast memory.\n";
    assert.ok(rulesOf(checkLessonText(missing, "t.md")).includes("missing-framing-question"));
    assert.ok(rulesOf(checkLessonText(placeholder, "t.md")).includes("missing-framing-question"));

    const viaHeading = "## Framing question\n\nWhy not cache every page forever?\n\n### intro: Speed\n\n> **Narrator:** Fast memory.\n";
    const viaFrontmatter = "---\nframing_question: Why not cache every page forever?\n---\n\n### intro: Speed\n\n> **Narrator:** Fast memory.\n";
    assert.deepEqual(byRule(checkLessonText(CLEAN_TWO_HOST, "t.md"), "missing-framing-question"), []);
    assert.deepEqual(byRule(checkLessonText(viaHeading, "t.md"), "missing-framing-question"), []);
    assert.deepEqual(byRule(checkLessonText(viaFrontmatter, "t.md"), "missing-framing-question"), []);
  });

  it("positional-lesson-slug catches fragile IDs and allows semantic slugs including technical names", () => {
    for (const heading of ["### m0: Intro", "### M1: Cache hits", "## lesson-2: Eviction", "## Lesson 3 — Splits", "### ep1: Start"]) {
      const doc = `**Framing question:** Why cache?\n\n${heading}\n\n> **Narrator:** A hit returns in six milliseconds.\n`;
      assert.ok(rulesOf(checkLessonText(doc, "t.md")).includes("positional-lesson-slug"), `missed ${heading}`);
    }

    const metaSlug = "**Framing question:** Why cache?\n\n### intro: Start\n- **Slug:** m2\n\n> **Narrator:** Fast hit.\n";
    assert.ok(rulesOf(checkLessonText(metaSlug, "t.md")).includes("positional-lesson-slug"));

    for (const good of [
      "### intro: Fast answers",
      "### why-caching-works: Why caching works",
      "### in-code-lru: In code eviction",
      "### l1-cache: Why L1 cache beats RAM",
      "### s3-buckets: Object storage",
    ]) {
      const doc = `**Framing question:** Why cache?\n\n${good}\n\n> **Narrator:** A hit returns in six milliseconds.\n`;
      assert.deepEqual(byRule(checkLessonText(doc, "t.md"), "positional-lesson-slug"), [], `false positive on ${good}`);
    }
  });

  it("raw-code-spoken catches code syntax in dialogue and ignores fenced blocks", () => {
    for (const badLine of [
      "> **Host:** Inspect cache_hit_ratio on every request.",
      "> **Host:** Constants like MAX_CACHE_SIZE set the cap.",
      "> **Host:** Call fetch(key) to load the item.",
      "> **Host:** Check entries[0] first.",
      "> **Host:** The shape is (1, 8, 21) in memory.",
      "> **Host:** Pass std::map into the lookup.",
      "> **Host:** Map key -> value directly.",
      "> **Host:** Arrow callbacks like x => x run next.",
    ]) {
      const doc = `**Framing question:** Why cache?\n\n### intro: Test\n\n${badLine}\n`;
      const hits = byRule(checkLessonText(doc, "t.md"), "raw-code-spoken");
      assert.ok(hits.length > 0, `missed raw code in: ${badLine}`);
      assert.equal(hits[0]?.severity, "error");
    }

    const codeInFence = [
      "**Framing question:** Why cache?",
      "",
      "### in-code-lru: Eviction",
      "",
      "```python",
      "def fetch_entry(cache_map, key):",
      "    return cache_map[0]  # (1, 8, 21) -> hit",
      "```",
      "",
      "> **Narrator:** On screen the lookup function pulls the newest entry from the cache map in constant time.",
    ].join("\n");
    assert.deepEqual(byRule(checkLessonText(codeInFence, "t.md"), "raw-code-spoken"), []);
  });

  it("unnatural-spoken-number catches scientific notation, long decimals, and digit traps", () => {
    for (const badLine of [
      "> **Narrator:** Collision probability drops to 2.67e-10.",
      "> **Narrator:** The constant starts at 3.14159.",
      "> **Narrator:** The drift is one point oh oh oh.",
      "> **Narrator:** Latency is zero point zero zero four seconds.",
    ]) {
      const doc = `**Framing question:** Why cache?\n\n### intro: Numbers\n\n${badLine}\n`;
      assert.ok(rulesOf(checkLessonText(doc, "t.md")).includes("unnatural-spoken-number"), `missed: ${badLine}`);
    }

    const cleanNums = [
      "**Framing question:** Why cache?",
      "",
      "### intro: Numbers",
      "",
      "```json",
      '{ "type": "table", "rows": [["Error", "2.67e-10"], ["Pi", "3.14159"]] }',
      "```",
      "",
      "> **Narrator:** Version 2.1.100 cut latency to 1.5 seconds, down from about four hundred milliseconds on cold misses.",
    ].join("\n");
    assert.deepEqual(byRule(checkLessonText(cleanNums, "t.md"), "unnatural-spoken-number"), []);
  });

  it("imbalanced-dialogue catches straight-man partners and stays quiet on balanced two-host and solo scripts", () => {
    const straightMan = [
      "**Framing question:** Why cache?",
      "",
      "### intro: Headers",
      "",
      "> **Host:** Every HTTP response can carry a freshness header specifying how many seconds browsers and shared proxies may reuse that page without waking the origin server again.",
      "> **Partner:** Right.",
      "> **Host:** Once the freshness timer runs out, the cache sends a conditional request carrying the entity tag from the earlier response so the origin can confirm nothing changed.",
      "> **Partner:** Makes sense.",
    ].join("\n");
    assert.ok(rulesOf(checkLessonText(straightMan, "t.md")).includes("imbalanced-dialogue"));

    // Balanced two-host stays quiet.
    assert.deepEqual(byRule(checkLessonText(CLEAN_TWO_HOST, "t.md"), "imbalanced-dialogue"), []);
    // Single-speaker solo narrator MUST stay completely quiet.
    assert.deepEqual(byRule(checkLessonText(CLEAN_SOLO, "t.md"), "imbalanced-dialogue"), []);

    // Custom threshold can flag a 25% partner if --min-partner-share is raised to 0.45.
    const stricter = byRule(
      checkLessonText(CLEAN_TWO_HOST, "t.md", { minPartnerShare: 0.49 }),
      "imbalanced-dialogue",
    );
    assert.ok(stricter.length > 0);
  });

  it("overlong-micro-lesson fires above maxWords and stays quiet at or below limit", () => {
    const tooLong = `**Framing question:** Why cache?\n\n### intro: Crowded\n\n> **Narrator:** ${Array(421).fill("cache").join(" ")}.\n`;
    const justFine = `**Framing question:** Why cache?\n\n### intro: Focused\n\n> **Narrator:** ${Array(420).fill("cache").join(" ")}.\n`;
    assert.ok(rulesOf(checkLessonText(tooLong, "t.md")).includes("overlong-micro-lesson"));
    assert.deepEqual(byRule(checkLessonText(justFine, "t.md"), "overlong-micro-lesson"), []);
    assert.ok(
      rulesOf(checkLessonText(CLEAN_SOLO, "t.md", { maxWords: 20 })).includes("overlong-micro-lesson"),
    );
  });

  it("cross-lane-leak catches cross-format references and toy apologies", () => {
    for (const phrase of [
      "See the chapter for the full proof.",
      "As the video shows, caches drop old keys.",
      "This toy example uses only four rows.",
      "Finish the benchmark in this lab.",
    ]) {
      const doc = `**Framing question:** Why cache?\n\n### intro: Leak\n\n> **Narrator:** ${phrase}\n`;
      assert.ok(rulesOf(checkLessonText(doc, "t.md")).includes("cross-lane-leak"), `missed: ${phrase}`);
    }
    assert.deepEqual(byRule(checkLessonText(CLEAN_TWO_HOST, "t.md"), "cross-lane-leak"), []);
  });

  it("invalid-screen-json catches broken and unclosed json fences and allows valid json", () => {
    const badJson = "**Framing question:** Why cache?\n\n### intro: Cue\n\n```json\n{ \"type\": \"statement\", }\n```\n\n> **Narrator:** Fast hit.\n";
    const unclosed = "**Framing question:** Why cache?\n\n### intro: Cue\n\n```json\n{ \"type\": \"statement\" }\n";
    assert.ok(rulesOf(checkLessonText(badJson, "t.md")).includes("invalid-screen-json"));
    assert.ok(rulesOf(checkLessonText(unclosed, "t.md")).includes("invalid-screen-json"));
    assert.deepEqual(byRule(checkLessonText(CLEAN_TWO_HOST, "t.md"), "invalid-screen-json"), []);
  });

  it("attaches Do: and Never: clauses to every finding", () => {
    const bloated = fs.readFileSync(path.join(FIXTURES, "bloated-script.md"), "utf-8");
    const findings = checkLessonText(bloated, "bloated-script.md");
    assert.ok(findings.length >= 6);
    for (const f of findings) {
      assert.match(f.message, /Do: /, `${f.rule} missing Do:`);
      assert.match(f.message, /Never: /, `${f.rule} missing Never:`);
    }
  });
});

describe("fixtures and built-in self-test", () => {
  it("passes selfTest() across all 8 rules", () => {
    assert.equal(RULES.length, 8);
    assert.deepEqual(selfTest(), []);
  });

  it("catches all planted defects in bloated-script.md and stays quiet on clean-script.md", () => {
    const bloated = fs.readFileSync(path.join(FIXTURES, "bloated-script.md"), "utf-8");
    const bloatedRules = new Set(rulesOf(checkLessonText(bloated, "bloated-script.md")));
    for (const expected of [
      "missing-framing-question",
      "positional-lesson-slug",
      "raw-code-spoken",
      "unnatural-spoken-number",
      "imbalanced-dialogue",
      "cross-lane-leak",
    ]) {
      assert.ok(bloatedRules.has(expected), `bloated-script.md should trigger ${expected}`);
    }

    const clean = fs.readFileSync(path.join(FIXTURES, "clean-script.md"), "utf-8");
    assert.deepEqual(checkLessonText(clean, "clean-script.md"), []);
  });

  it("counts words cleanly", () => {
    assert.equal(countWords("Caching cuts latency from 420 ms to 6 ms."), 9);
    assert.equal(countWords(""), 0);
  });
});

describe("CLI contract", () => {
  it("exits 0 on clean input and 1 on errors", () => {
    assert.equal(runCli(CLEAN_TWO_HOST).status, 0);
    assert.equal(runCli(CLEAN_SOLO).status, 0);
    const missingFraming = "### intro: Speed\n\n> **Narrator:** Fast memory.\n";
    assert.equal(runCli(missingFraming).status, 1);
  });

  it("honors --fail-on warning and --fail-on never", () => {
    const warnOnly = "**Framing question:** Why cache?\n\n### m1: Speed\n\n> **Narrator:** Fast memory.\n";
    assert.equal(runCli(warnOnly).status, 0);
    assert.equal(runCli(warnOnly, "--fail-on", "warning").status, 1);
    const errScript = "### m1: Speed\n\n> **Narrator:** Call fetch_key().\n";
    assert.equal(runCli(errScript, "--fail-on", "never").status, 0);
  });

  it("emits valid JSON with --json and reads stdin via -", () => {
    const res = spawnSync(process.execPath, [LINTER, "--json", "-"], {
      input: "### m1: Speed\n\n> **Narrator:** Call fetch_key().\n",
      encoding: "utf-8",
    });
    assert.equal(res.status, 1);
    const payload = JSON.parse(res.stdout) as {
      version: string;
      counts: { error: number; warning: number; info: number };
      findings: { path: string; rule: string }[];
    };
    assert.match(payload.version, /^\d+\.\d+\.\d+$/);
    assert.ok(payload.counts.error >= 2);
    assert.ok(payload.counts.warning >= 1);
    assert.equal(payload.findings[0]?.path, "<stdin>");
  });

  it("exits 0 on --self-test", () => {
    const res = spawnSync(process.execPath, [LINTER, "--self-test"], { encoding: "utf-8" });
    assert.equal(res.status, 0, res.stdout + res.stderr);
    assert.match(res.stdout, /ok — \d+ checks across 8 rules/);
  });

  it("exits 2 on missing file or bad arguments", () => {
    assert.equal(spawnSync(process.execPath, [LINTER, "no-such-lesson.md"], { encoding: "utf-8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [LINTER], { encoding: "utf-8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [LINTER, "--fail-on", "bogus", "-"], { encoding: "utf-8" }).status, 2);
    assert.equal(spawnSync(process.execPath, [LINTER, "--max-words", "0", "-"], { encoding: "utf-8" }).status, 2);
    assert.equal(
      spawnSync(process.execPath, [LINTER, "--min-partner-share", "1.5", "-"], { encoding: "utf-8" }).status,
      2,
    );
    assert.throws(() => parseArgs(["--unknown"]), /unrecognized argument/);
  });

  it("runs directly, through a path with spaces, and through a symlink", (t) => {
    const direct = spawnSync(process.execPath, [LINTER, "--version"], { encoding: "utf-8" });
    assert.equal(direct.status, 0, direct.stderr);
    assert.match(direct.stdout, /^lesson_lint\.mjs \d+\.\d+\.\d+/);

    const spaceRoot = fs.mkdtempSync(path.join(os.tmpdir(), "lesson lint "));
    const copy = path.join(spaceRoot, "lesson_lint.mjs");
    fs.copyFileSync(LINTER, copy);
    const spaced = spawnSync(process.execPath, [copy, "--version"], { encoding: "utf-8" });
    fs.rmSync(spaceRoot, { recursive: true, force: true });
    assert.equal(spaced.status, 0, spaced.stderr);
    assert.match(spaced.stdout, /^lesson_lint\.mjs \d+\.\d+\.\d+/);

    const linkRoot = fs.mkdtempSync(path.join(os.tmpdir(), "lesson-lint-link-"));
    const link = path.join(linkRoot, "lesson_lint.mjs");
    try {
      fs.symlinkSync(LINTER, link);
    } catch (err) {
      fs.rmSync(linkRoot, { recursive: true, force: true });
      t.skip(`cannot create symlinks in this environment: ${String(err)}`);
      return;
    }
    const viaLink = spawnSync(process.execPath, [link, "--version"], { encoding: "utf-8" });
    fs.rmSync(linkRoot, { recursive: true, force: true });
    assert.equal(viaLink.status, 0, viaLink.stderr);
    assert.match(viaLink.stdout, /^lesson_lint\.mjs \d+\.\d+\.\d+/);
  });
});

describe("shipped skill package hygiene", () => {
  it("keeps SKILL.md concise with valid frontmatter and resolving links", () => {
    const skillMd = fs.readFileSync(path.join(SKILL, "SKILL.md"), "utf-8");
    const lines = skillMd.split("\n");
    assert.ok(lines.length <= 120, `SKILL.md has ${lines.length} lines (limit 120)`);
    assert.match(skillMd, /^---\nname: teaching-write-lessons\ndescription: .+\n---/);
    assert.ok(fs.existsSync(path.join(SKILL, "agents", "openai.yaml")));

    const links = [...skillMd.matchAll(/\]\((reference\/[^)]+)\)/g)].map((m) => m[1]!);
    assert.ok(links.length >= 6);
    for (const rel of links) {
      assert.ok(fs.existsSync(path.join(SKILL, rel)), `broken link: ${rel}`);
    }
  });

  it("declares Writes files? in every command playbook", () => {
    for (const name of ["audit.md", "outline.md", "draft.md", "review.md"]) {
      const content = fs.readFileSync(path.join(SKILL, "reference", name), "utf-8");
      assert.match(content, /Writes files\?/, `${name} missing Writes files? declaration`);
    }
  });

  it("keeps the skill portable with no hardcoded user or host paths", () => {
    const hardcodedHostPath = /\/Users\/|\/home\/|\/root\/github\//;

    const walk = (dir: string): string[] => {
      const files: string[] = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) files.push(...walk(full));
        else files.push(full);
      }
      return files;
    };

    for (const file of [...walk(SKILL), ...walk(FIXTURES)]) {
      const content = fs.readFileSync(file, "utf-8");
      assert.doesNotMatch(content, hardcodedHostPath, `hardcoded host path in ${file}`);
    }
  });
});
