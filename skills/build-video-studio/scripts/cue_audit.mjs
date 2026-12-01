#!/usr/bin/env node
/**
 * cue_audit.mjs: deterministic cue, timing, and lexicon checker for video studios.
 *
 *     node cue_audit.mjs units/demo-unit
 *     node cue_audit.mjs --json --fail-on warning units/demo-unit
 *     node cue_audit.mjs --lexicon voice/lexicon.json units/demo-unit/scenes/demo-intro.jsx
 *     node cue_audit.mjs --self-test
 *
 * Node 18+ standard library only. Zero install step.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const VERSION = "1.0.0";
export const SEVERITIES = ["error", "warning", "info"];

const IGNORED_DIRS = new Set([
  ".git", "node_modules", "dist", "build", "out", "target", "vendor",
  ".venv", "venv", "__pycache__", ".cache", "coverage",
]);
const WORD_RUN = /[\p{L}\p{N}'’]+/gu;
const POSITIONAL_SLUG_RE = /(?:^|[-_])(?:m|ep|part|scene|lesson)\d+$/i;

export const RULES = {
  "invalid-timing-json": {
    id: "invalid-timing-json",
    severity: "error",
    do: "Regenerate the timing file from the voice adapter so it is valid JSON with a positive numeric duration and a lines array.",
    never: "Hand-edit placeholder numbers or delete the timing file to silence the audit.",
  },
  "variant-key-mismatch": {
    id: "variant-key-mismatch",
    severity: "error",
    do: "Set timing.variant to match the <slug>.timing.json filename stem and re-export from the voice step.",
    never: "Rename a timing file without updating timing.variant and its paired audio and scene slug.",
  },
  "non-monotonic-words": {
    id: "non-monotonic-words",
    severity: "error",
    do: "Re-extract word timestamps from the rendered audio alignment and verify duration matches ffprobe.",
    never: "Clamp timestamps by hand or pad duration beyond the actual audio length.",
  },
  "missing-word-timings": {
    id: "missing-word-timings",
    severity: "warning",
    do: "Use a TTS endpoint or forced aligner that writes word timestamps for every spoken line.",
    never: "Animate narration beats with guessed frame counts when word timings are absent.",
  },
  "unresolved-cue-word": {
    id: "unresolved-cue-word",
    severity: "error",
    do: "Update the scene cue to a word spoken in that line, or re-voice the line and regenerate timing.json.",
    never: "Hardcode a frame fallback or suppress the cue check after narration text changes.",
  },
  "unconfirmed-lexicon-entry": {
    id: "unconfirmed-lexicon-entry",
    severity: "warning",
    do: "Listen to a synthesis sample of the term, adjust say if needed, and remove confirm: true once verified by ear.",
    never: "Render final audio with unverified acronyms or terms still marked confirm: true.",
  },
  "positional-unit-key": {
    id: "positional-unit-key",
    severity: "warning",
    do: "Name the lesson with a semantic slug describing the concept so reordering scenes never shifts keys.",
    never: "Key timing files or scenes by positional numbers like -m0, -m1, or -ep1.",
  },
};

export class Finding {
  /** @param {string} filePath @param {number} line @param {number} column @param {string} ruleId @param {string} detail @param {string | null} [location] */
  constructor(filePath, line, column, ruleId, detail, location = null) {
    const rule = RULES[ruleId];
    if (!rule) throw new Error(`unknown rule: ${ruleId}`);
    this.path = filePath;
    this.line = line;
    this.column = column;
    this.location = location ?? `line ${line}`;
    this.severity = rule.severity;
    this.rule = rule.id;
    this.message = `${detail} Do: ${rule.do} Never: ${rule.never}`;
  }

  format() {
    return `${this.path}:${this.line}:${this.column}: ${this.severity} [${this.rule}] ${this.message}`;
  }

  asObject() {
    return {
      path: this.path, line: this.line, column: this.column, location: this.location,
      severity: this.severity, rule: this.rule, message: this.message,
    };
  }
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const normalizeWord = (word) => String(word).toLowerCase().replace(/[^\p{L}\p{N}'’]/gu, "");

function lineColumnAt(source, index) {
  const lines = source.slice(0, Math.max(0, index)).split("\n");
  return { line: lines.length, column: (lines[lines.length - 1]?.length ?? 0) + 1 };
}

function findKeyLine(rawText, needle) {
  const idx = rawText.indexOf(needle);
  return idx < 0 ? { line: 1, column: 1 } : lineColumnAt(rawText, idx);
}

// --- Word alignment & lexicon matching --------------------------------------

export function createWordMatcher(lexicon) {
  const allAliases = Array.isArray(lexicon?.aliases) ? lexicon.aliases : [];
  const spokenAliases = allAliases
    .filter((a) => a && typeof a.written === "string" && typeof a.say === "string" && !a.inline)
    .sort((a, b) => b.written.length - a.written.length);

  function spoken(text) {
    let out = String(text ?? "");
    for (const { written, say } of spokenAliases) {
      out = out.replace(new RegExp(`(?<![\\w-])${escapeRegExp(written)}(?![\\w-])`, "g"), say);
    }
    return out;
  }

  function writtenWords(text) {
    const clean = String(text ?? "").replace(/\[[^\]]*\]\s*/g, "");
    const out = [];
    let k = 0;
    for (const m of clean.matchAll(WORD_RUN)) {
      const idx = m.index ?? 0;
      const before = clean[idx - 1] ?? " ";
      const after = clean[idx + m[0].length] ?? " ";
      const said = before === "-" || after === "-" ? m[0] : spoken(m[0]);
      out.push({ text: m[0], k });
      k += (said.match(WORD_RUN) ?? []).length;
    }
    return out;
  }

  function findCueWord(lineText, cueWord, nth = 0) {
    const target = normalizeWord(cueWord);
    if (!target) return null;
    const words = writtenWords(lineText);
    const direct = words.filter((w) => normalizeWord(w.text).startsWith(target));
    if (direct[nth]) return direct[nth];

    // Fallback: line text may store post-lexicon spoken form while scene cues written form.
    const matchingAliases = allAliases.filter(
      (a) => a && typeof a.written === "string" && typeof a.say === "string" &&
        normalizeWord(a.written).startsWith(target),
    );
    for (const alias of matchingAliases) {
      const sayTokens = (alias.say.match(WORD_RUN) ?? []).map(normalizeWord);
      if (sayTokens.length === 0) continue;
      const hits = [];
      for (let i = 0; i <= words.length - sayTokens.length; i += 1) {
        if (sayTokens.every((tok, j) => normalizeWord(words[i + j].text) === tok)) hits.push(words[i]);
      }
      if (hits[nth]) return hits[nth];
    }
    return null;
  }

  return { spoken, writtenWords, findCueWord };
}

// --- Scene cue extraction ---------------------------------------------------

export function stripJsComments(source) {
  let out = "";
  let quote = null;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];
    if (quote) {
      out += ch;
      if (ch === "\\" && i + 1 < source.length) { out += next; i += 1; }
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") { quote = ch; out += ch; continue; }
    if (ch === "/" && next === "/") {
      out += "  ";
      i += 2;
      while (i < source.length && source[i] !== "\n") { out += " "; i += 1; }
      if (i < source.length) out += "\n";
      continue;
    }
    if (ch === "/" && next === "*") {
      out += "  ";
      i += 2;
      while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
        out += source[i] === "\n" ? "\n" : " ";
        i += 1;
      }
      if (i < source.length) { out += "  "; i += 1; }
      continue;
    }
    out += ch;
  }
  return out;
}

export function extractSceneCues(source) {
  const clean = stripJsComments(source);
  const strArg = `(?:"([^"\\n]+)"|'([^'\\n]+)')`;
  const patterns = [
    {
      re: new RegExp(`\\bcue\\(\\s*(\\d+)\\s*,\\s*${strArg}(?:\\s*,\\s*([^,()\\n;]+))?(?:\\s*,\\s*(\\d+))?\\s*\\)`, "g"),
      parse: (m) => ({
        lineIdx: Number.parseInt(m[1], 10),
        word: m[2] ?? m[3] ?? "",
        nth: m[5] !== undefined ? Number.parseInt(m[5], 10)
          : m[4] !== undefined && /^\d+$/.test(m[4].trim()) ? Number.parseInt(m[4].trim(), 10) : 0,
      }),
    },
    {
      re: new RegExp(`\\bwordTime\\(\\s*[^,()\\n;]+,\\s*(\\d+)\\s*,\\s*${strArg}(?:\\s*,\\s*(\\d+))?\\s*\\)`, "g"),
      parse: (m) => ({ lineIdx: Number.parseInt(m[1], 10), word: m[2] ?? m[3] ?? "", nth: m[4] ? Number.parseInt(m[4], 10) : 0 }),
    },
    {
      re: new RegExp(`\\bC\\.word\\(\\s*(\\d+)\\s*,\\s*${strArg}(?:\\s*,\\s*[\\d.]+)?(?:\\s*,\\s*(\\d+))?\\s*\\)`, "g"),
      parse: (m) => ({ lineIdx: Number.parseInt(m[1], 10), word: m[2] ?? m[3] ?? "", nth: m[4] ? Number.parseInt(m[4], 10) : 0 }),
    },
    {
      re: new RegExp(`\\bW\\(\\s*(\\d+)\\s*,\\s*${strArg}(?:\\s*,\\s*(\\d+))?\\s*\\)`, "g"),
      parse: (m) => ({ lineIdx: Number.parseInt(m[1], 10), word: m[2] ?? m[3] ?? "", nth: m[4] ? Number.parseInt(m[4], 10) : 0 }),
    },
  ];

  const seen = new Set();
  const cues = [];
  for (const { re, parse } of patterns) {
    for (const m of clean.matchAll(re)) {
      const parsed = parse(m);
      const id = `${parsed.lineIdx}:${parsed.word}:${parsed.nth}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const pos = lineColumnAt(source, m.index ?? 0);
      cues.push({ ...parsed, line: pos.line, column: pos.column });
    }
  }
  return cues.sort((a, b) => a.line - b.line || a.column - b.column);
}

// --- Rule checkers ----------------------------------------------------------

export function timingStem(filePath) {
  const base = path.basename(filePath);
  return base.endsWith(".timing.json") ? base.slice(0, -".timing.json".length) : path.parse(base).name;
}

/** @param {string} filePath @param {string} rawText @param {any} [lexicon] */
export function checkTimingFile(filePath, rawText, lexicon = null) {
  const findings = [];
  const stem = timingStem(filePath);
  if (POSITIONAL_SLUG_RE.test(stem)) {
    findings.push(new Finding(filePath, 1, 1, "positional-unit-key",
      `Timing filename stem "${stem}" uses a fragile positional key.`, `filename ${path.basename(filePath)}`));
  }

  let timing;
  try {
    timing = JSON.parse(rawText);
  } catch (err) {
    findings.push(new Finding(filePath, 1, 1, "invalid-timing-json", `Timing file is not valid JSON (${err.message}).`));
    return { timing: null, stem, findings };
  }

  const validRoot = timing !== null && typeof timing === "object" && !Array.isArray(timing) &&
    typeof timing.duration === "number" && Number.isFinite(timing.duration) && timing.duration > 0 &&
    Array.isArray(timing.lines);
  if (!validRoot) {
    findings.push(new Finding(filePath, 1, 1, "invalid-timing-json",
      "Timing file must be a JSON object with a positive numeric duration and a lines array."));
    return { timing: null, stem, findings };
  }

  if (typeof timing.variant !== "string" || timing.variant !== stem) {
    const pos = findKeyLine(rawText, '"variant"');
    findings.push(new Finding(filePath, pos.line, pos.column, "variant-key-mismatch",
      `timing.variant is ${JSON.stringify(timing.variant ?? null)}, expected "${stem}" to match filename.`, "variant"));
  }

  const { writtenWords } = createWordMatcher(lexicon);
  const maxAllowed = timing.duration + 1.0;
  let prevStart = -Infinity;

  for (let i = 0; i < timing.lines.length; i += 1) {
    const entry = timing.lines[i];
    if (!entry || typeof entry !== "object") continue;
    const spokenTokens = writtenWords(typeof entry.text === "string" ? entry.text : "");
    const words = entry.words;

    if (spokenTokens.length > 0 && (!Array.isArray(words) || words.length === 0)) {
      findings.push(new Finding(filePath, 1, 1, "missing-word-timings",
        `Line ${i} has ${spokenTokens.length} spoken word(s) but no word timestamps in words[].`, `lines[${i}]`));
      continue;
    }
    if (!Array.isArray(words)) continue;

    for (let w = 0; w < words.length; w += 1) {
      const pair = words[w];
      const validPair = Array.isArray(pair) && pair.length >= 2 &&
        typeof pair[0] === "number" && typeof pair[1] === "number" &&
        Number.isFinite(pair[0]) && Number.isFinite(pair[1]);
      if (!validPair) {
        findings.push(new Finding(filePath, 1, 1, "non-monotonic-words",
          `Line ${i} word ${w} has a malformed [start, end] tuple.`, `lines[${i}].words[${w}]`));
        continue;
      }
      const [start, end] = pair;
      if (start < 0 || end < start || start < prevStart || start > maxAllowed || end > maxAllowed) {
        const reason = start < 0 ? `negative start (${start})`
          : end < start ? `end (${end}) precedes start (${start})`
            : start < prevStart ? `start (${start}) goes backward before previous start (${prevStart})`
              : `timestamp [${start}, ${end}] exceeds duration + 1.0 (${maxAllowed.toFixed(2)})`;
        findings.push(new Finding(filePath, 1, 1, "non-monotonic-words",
          `Line ${i} word ${w} has non-monotonic or out-of-range timing: ${reason}.`, `lines[${i}].words[${w}]`));
      } else {
        prevStart = start;
      }
    }
  }
  return { timing, stem, findings };
}

export function checkLexiconFile(filePath, rawText) {
  const findings = [];
  const lexicon = JSON.parse(rawText);
  const aliases = Array.isArray(lexicon?.aliases) ? lexicon.aliases : [];
  for (let i = 0; i < aliases.length; i += 1) {
    const entry = aliases[i];
    if (entry && entry.confirm === true) {
      const pos = findKeyLine(rawText, typeof entry.written === "string" ? JSON.stringify(entry.written) : '"confirm"');
      findings.push(new Finding(filePath, pos.line, pos.column, "unconfirmed-lexicon-entry",
        `Lexicon entry "${entry.written ?? i}" -> "${entry.say ?? ""}" is still flagged confirm: true.`, `aliases[${i}]`));
    }
  }
  return { lexicon, findings };
}

function resolveCueAgainstTiming(cue, timing, lexicon, filePath) {
  const contentLines = timing.lines.filter((l) => l && l.beat !== "intro" && l.beat !== "outro");
  const targetLine = contentLines[cue.lineIdx];
  const loc = `line ${cue.line} (cue ${cue.lineIdx}:${cue.word})`;
  if (!targetLine) {
    return new Finding(filePath, cue.line, cue.column, "unresolved-cue-word",
      `Cue references line ${cue.lineIdx} word "${cue.word}", but timing only has ${contentLines.length} content line(s).`, loc);
  }
  const match = createWordMatcher(lexicon).findCueWord(targetLine.text ?? "", cue.word, cue.nth ?? 0);
  const timingSlot = match && Array.isArray(targetLine.words) ? targetLine.words[match.k] : null;
  if (!match || !timingSlot) {
    const detail = !match
      ? `Cue line ${cue.lineIdx} word "${cue.word}" (nth ${cue.nth ?? 0}) was not found in spoken text.`
      : `Cue line ${cue.lineIdx} word "${cue.word}" resolved to spoken index ${match.k}, missing from words[] (len ${targetLine.words?.length ?? 0}).`;
    return new Finding(filePath, cue.line, cue.column, "unresolved-cue-word", detail, loc);
  }
  return null;
}

/** @param {string} filePath @param {string} rawText @param {any} timing @param {any} [lexicon] */
export function checkSceneCues(filePath, rawText, timing, lexicon = null) {
  const cues = extractSceneCues(rawText);
  const findings = [];
  for (const cue of cues) {
    const finding = resolveCueAgainstTiming(cue, timing, lexicon, filePath);
    if (finding) findings.push(finding);
  }
  return { totalCues: cues.length, findings };
}

/** @param {string} filePath @param {string} rawText @param {Map<string, any>} timingByStem @param {any} [lexicon] */
export function checkCuesManifest(filePath, rawText, timingByStem, lexicon = null) {
  const data = JSON.parse(rawText);
  const findings = [];
  let totalCues = 0;

  const inspectList = (stem, list) => {
    const timing = timingByStem.get(stem);
    if (!timing || !Array.isArray(list)) return;
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const word = String(item.word ?? "");
      const pos = findKeyLine(rawText, JSON.stringify(word));
      totalCues += 1;
      const finding = resolveCueAgainstTiming(
        { lineIdx: Number(item.line), word, nth: item.nth !== undefined ? Number(item.nth) : 0, line: pos.line, column: pos.column },
        timing, lexicon, filePath,
      );
      if (finding) findings.push(finding);
    }
  };

  if (Array.isArray(data)) {
    for (const item of data) if (item && typeof item.variant === "string") inspectList(item.variant, [item]);
  } else if (data && typeof data === "object") {
    if (typeof data.variant === "string" && Array.isArray(data.cues)) inspectList(data.variant, data.cues);
    if (data.scenes && typeof data.scenes === "object") {
      for (const [stem, list] of Object.entries(data.scenes)) inspectList(stem, list);
    }
  }
  return { totalCues, findings };
}

// --- Discovery & orchestration ----------------------------------------------

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && !IGNORED_DIRS.has(entry.name)) out.push(...walkFiles(path.join(dir, entry.name)));
    else if (entry.isFile()) out.push(path.join(dir, entry.name));
  }
  return out.sort();
}

const isLexiconFile = (p) => ["lexicon.json", "pronunciation-lexicon.json"].includes(path.basename(p));
const isCuesFile = (p) => path.basename(p) === "cues.json" || path.basename(p).endsWith(".cues.json");
const isSceneFile = (p) =>
  [".jsx", ".js", ".tsx", ".ts"].includes(path.extname(p).toLowerCase()) &&
  !/\.(?:test|spec|config)\./i.test(path.basename(p)) &&
  ["scenes", "diorama", "motion", "clips"].includes(path.basename(path.dirname(p)).toLowerCase());

function mergeLexicons(lexicons) {
  const aliases = [];
  for (const lex of lexicons) if (Array.isArray(lex?.aliases)) aliases.push(...lex.aliases);
  return { aliases };
}

function discoverAdjacentTiming(sceneOrCuePath) {
  const stem = path.basename(sceneOrCuePath).replace(/\.(?:cues\.json|jsx|js|tsx|ts)$/, "");
  const dir = path.dirname(sceneOrCuePath);
  return [path.join(dir, `${stem}.timing.json`), path.join(path.resolve(dir, ".."), "voice", `${stem}.timing.json`)]
    .find((p) => fs.existsSync(p)) ?? null;
}

/** @param {string} targetPath @param {{ lexicon?: any }} [options] */
export function auditTarget(targetPath, options = {}) {
  const stat = fs.statSync(targetPath);
  const findings = [];
  const checked = { timingFiles: 0, sceneFiles: 0, cueFiles: 0, lexiconFiles: 0, totalCues: 0 };
  const loadedLexicons = options.lexicon ? [options.lexicon] : [];

  if (stat.isFile()) {
    const raw = fs.readFileSync(targetPath, "utf-8");
    const lex = mergeLexicons(loadedLexicons);
    if (targetPath.endsWith(".timing.json")) {
      checked.timingFiles += 1;
      findings.push(...checkTimingFile(targetPath, raw, lex).findings);
    } else if (isLexiconFile(targetPath)) {
      checked.lexiconFiles += 1;
      findings.push(...checkLexiconFile(targetPath, raw).findings);
    } else if (isCuesFile(targetPath)) {
      checked.cueFiles += 1;
      const timingByStem = new Map();
      const adj = discoverAdjacentTiming(targetPath);
      if (adj) {
        const t = checkTimingFile(adj, fs.readFileSync(adj, "utf-8"), lex);
        if (t.timing) timingByStem.set(t.stem, t.timing);
      }
      const res = checkCuesManifest(targetPath, raw, timingByStem, lex);
      checked.totalCues += res.totalCues;
      findings.push(...res.findings);
    } else {
      checked.sceneFiles += 1;
      const adj = discoverAdjacentTiming(targetPath);
      if (adj) {
        const t = checkTimingFile(adj, fs.readFileSync(adj, "utf-8"), lex);
        if (t.timing) {
          const res = checkSceneCues(targetPath, raw, t.timing, lex);
          checked.totalCues += res.totalCues;
          findings.push(...res.findings);
        }
      }
    }
    return { findings, checked };
  }

  const files = walkFiles(targetPath);
  for (const lf of files.filter(isLexiconFile)) {
    checked.lexiconFiles += 1;
    const res = checkLexiconFile(lf, fs.readFileSync(lf, "utf-8"));
    loadedLexicons.push(res.lexicon);
    findings.push(...res.findings);
  }
  const mergedLexicon = mergeLexicons(loadedLexicons);

  const timingByStem = new Map();
  const timingByDirStem = new Map();
  for (const tf of files.filter((f) => f.endsWith(".timing.json"))) {
    checked.timingFiles += 1;
    const res = checkTimingFile(tf, fs.readFileSync(tf, "utf-8"), mergedLexicon);
    findings.push(...res.findings);
    if (res.timing) {
      timingByStem.set(res.stem, res.timing);
      const unitRoot = path.basename(path.dirname(tf)) === "voice" ? path.resolve(tf, "../..") : path.dirname(tf);
      timingByDirStem.set(`${unitRoot}::${res.stem}`, res.timing);
    }
  }

  for (const sf of files.filter(isSceneFile)) {
    const stem = path.parse(sf).name;
    const timing = timingByDirStem.get(`${path.resolve(sf, "../..")}::${stem}`) ?? timingByStem.get(stem);
    if (!timing) continue;
    checked.sceneFiles += 1;
    const res = checkSceneCues(sf, fs.readFileSync(sf, "utf-8"), timing, mergedLexicon);
    checked.totalCues += res.totalCues;
    findings.push(...res.findings);
  }

  for (const cf of files.filter(isCuesFile)) {
    checked.cueFiles += 1;
    const res = checkCuesManifest(cf, fs.readFileSync(cf, "utf-8"), timingByStem, mergedLexicon);
    checked.totalCues += res.totalCues;
    findings.push(...res.findings);
  }
  return { findings, checked };
}

// --- Self-test & CLI --------------------------------------------------------

export function selfTest() {
  const failures = [];
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cue-audit-selftest-"));
  const write = (rel, content) => {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf-8");
    return full;
  };
  const expectRule = (label, ruleId, findings, shouldFire) => {
    const hit = findings.some((f) => f.rule === ruleId);
    if (shouldFire && !hit) failures.push(`${label}: expected ${ruleId} to fire`);
    if (!shouldFire && hit) failures.push(`${label}: expected ${ruleId} to stay quiet`);
  };

  try {
    write("clean/voice/hash-ring.timing.json", JSON.stringify({
      variant: "hash-ring", duration: 4.5,
      lines: [{ text: "The API routes keys cleanly.", words: [[0.2, 0.4], [0.4, 0.6], [0.6, 0.8], [0.8, 1.0], [1.1, 1.4], [1.4, 1.7], [1.8, 2.3]] }],
    }));
    write("clean/voice/lexicon.json", JSON.stringify({ aliases: [{ written: "API", say: "ay pee eye" }] }));
    write("clean/scenes/hash-ring.jsx", 'export const t = cue(0, "cleanly");\n');
    const cleanFindings = auditTarget(path.join(root, "clean")).findings;
    for (const ruleId of Object.keys(RULES)) expectRule(`clean/${ruleId}`, ruleId, cleanFindings, false);

    expectRule("fires/invalid-timing-json", "invalid-timing-json", auditTarget(write("bad-json/voice/intro.timing.json", "{ broken")).findings, true);
    expectRule("fires/variant-key-mismatch", "variant-key-mismatch",
      auditTarget(write("bad-var/voice/intro.timing.json", JSON.stringify({ variant: "outro", duration: 2.0, lines: [] }))).findings, true);
    expectRule("fires/non-monotonic-words", "non-monotonic-words",
      auditTarget(write("bad-mono/voice/intro.timing.json",
        JSON.stringify({ variant: "intro", duration: 3.0, lines: [{ text: "one two", words: [[1.2, 1.5], [0.9, 1.1]] }] }))).findings, true);
    expectRule("fires/missing-word-timings", "missing-word-timings",
      auditTarget(write("bad-miss/voice/intro.timing.json",
        JSON.stringify({ variant: "intro", duration: 2.0, lines: [{ text: "spoken words here", words: [] }] }))).findings, true);
    write("bad-cue/voice/intro.timing.json", JSON.stringify({ variant: "intro", duration: 2.0, lines: [{ text: "hello world", words: [[0.1, 0.4], [0.5, 0.9]] }] }));
    write("bad-cue/scenes/intro.jsx", 'const x = cue(0, "missing");\n');
    expectRule("fires/unresolved-cue-word", "unresolved-cue-word", auditTarget(path.join(root, "bad-cue")).findings, true);
    expectRule("fires/unconfirmed-lexicon-entry", "unconfirmed-lexicon-entry",
      auditTarget(write("bad-lex/voice/lexicon.json", JSON.stringify({ aliases: [{ written: "SIMD", say: "sim dee", confirm: true }] }))).findings, true);
    expectRule("fires/positional-unit-key", "positional-unit-key",
      auditTarget(write("bad-pos/voice/topic-m0.timing.json", JSON.stringify({ variant: "topic-m0", duration: 2.0, lines: [] }))).findings, true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  return failures;
}

const USAGE = `usage: cue_audit.mjs [-h] [--json] [--fail-on {error,warning,info,never}] [--lexicon PATH] [--self-test] [--version] TARGET [TARGET ...]

Audit voice timing files, scene cue lookups, and pronunciation lexicons.

positional arguments:
  TARGET                unit directory, timing file, scene file, cues.json, or lexicon.json

options:
  -h, --help            show this help message and exit
  --json                write findings as JSON
  --fail-on {error,warning,info,never}
                        lowest severity that makes the exit status 1 (default: error)
  --lexicon PATH        explicit pronunciation lexicon JSON for word-alias expansion
  --self-test           verify every rule fires on a bad fixture and stays quiet on a clean fixture
  --version             show program's version number and exit`;

export function parseArgs(argv) {
  const args = { paths: [], json: false, failOn: "error", lexicon: null, selfTest: false };
  const failOns = [...SEVERITIES, "never"];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") return { help: true };
    else if (arg === "--version") return { version: true };
    else if (arg === "--self-test") args.selfTest = true;
    else if (arg === "--json") args.json = true;
    else if (arg === "--lexicon") args.lexicon = argv[++i];
    else if (arg.startsWith("--lexicon=")) args.lexicon = arg.slice(10);
    else if (arg === "--fail-on" || arg.startsWith("--fail-on=")) {
      args.failOn = arg.includes("=") ? arg.slice(10) : argv[++i];
      if (!failOns.includes(args.failOn)) throw new Error(`argument --fail-on: invalid choice '${args.failOn}' (choose from ${failOns.join(", ")})`);
    } else if (arg.startsWith("--")) throw new Error(`unrecognized argument: ${arg}`);
    else args.paths.push(arg);
  }
  if ((argv.includes("--lexicon") || args.lexicon !== null) && (!args.lexicon || args.lexicon.startsWith("--"))) {
    throw new Error("--lexicon requires a nonempty path");
  }
  if (args.paths.length === 0 && !args.selfTest) throw new Error("the following arguments are required: TARGET");
  return args;
}

export function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); } catch (exc) { process.stderr.write(`${USAGE}\ncue_audit.mjs: error: ${exc.message}\n`); return 2; }
  if (args.help) { process.stdout.write(`${USAGE}\n`); return 0; }
  if (args.version) { process.stdout.write(`cue_audit.mjs ${VERSION}\n`); return 0; }
  if (args.selfTest) {
    const failures = selfTest();
    for (const f of failures) process.stdout.write(`FAIL ${f}\n`);
    process.stdout.write(failures.length === 0 ? `ok: ${Object.keys(RULES).length} rules verified (fires and passes)\n` : `${failures.length} self-test check(s) failed\n`);
    return failures.length === 0 ? 0 : 1;
  }

  let explicitLexicon = null;
  const allFindings = [];
  const totals = { timingFiles: 0, sceneFiles: 0, cueFiles: 0, lexiconFiles: 0, totalCues: 0 };

  if (args.lexicon) {
    try {
      const res = checkLexiconFile(args.lexicon, fs.readFileSync(args.lexicon, "utf-8"));
      explicitLexicon = res.lexicon;
      totals.lexiconFiles += 1;
      allFindings.push(...res.findings);
    } catch (exc) {
      process.stderr.write(`cue_audit.mjs: cannot read lexicon ${args.lexicon}: ${exc.message}\n`);
      return 2;
    }
  }

  for (const target of args.paths) {
    try {
      const { findings, checked } = auditTarget(target, { lexicon: explicitLexicon });
      allFindings.push(...findings);
      totals.timingFiles += checked.timingFiles;
      totals.sceneFiles += checked.sceneFiles;
      totals.cueFiles += checked.cueFiles;
      totals.lexiconFiles += checked.lexiconFiles;
      totals.totalCues += checked.totalCues;
    } catch (exc) {
      process.stderr.write(`cue_audit.mjs: ${exc.message}\n`);
      return 2;
    }
  }

  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, allFindings.filter((f) => f.severity === s).length]));
  if (args.json) {
    process.stdout.write(JSON.stringify({ version: VERSION, counts, checked: totals, findings: allFindings.map((f) => f.asObject()) }, null, 2) + "\n");
  } else {
    for (const finding of allFindings) process.stdout.write(`${finding.format()}\n`);
    process.stderr.write(
      `${allFindings.length} findings (${SEVERITIES.map((s) => `${counts[s]} ${s}`).join(", ")}); ` +
        `checked ${totals.timingFiles} timing, ${totals.sceneFiles} scene, ${totals.cueFiles} cue, ${totals.lexiconFiles} lexicon files (${totals.totalCues} cues)\n`,
    );
  }
  if (args.failOn === "never") return 0;
  const threshold = SEVERITIES.indexOf(args.failOn);
  return allFindings.some((f) => SEVERITIES.indexOf(f.severity) <= threshold) ? 1 : 0;
}

if (process.argv[1] && fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1])) {
  process.exitCode = main();
}
