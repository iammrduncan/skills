#!/usr/bin/env node
/**
 * lesson_lint.mjs — deterministic structural and spoken-line linter for modular
 * technical lesson scripts.
 *
 *     node lesson_lint.mjs lessons.md
 *     node lesson_lint.mjs --json --fail-on warning lessons.md
 *     node lesson_lint.mjs --self-test
 *
 * Node.js 18+ standard library only. Zero dependencies, no install step.
 * Reports deterministic checks only; never replaces pedagogical judgement.
 */

import fs from "node:fs";
import { fileURLToPath } from "node:url";

export const VERSION = "1.0.0";
export const SEVERITIES = ["error", "warning", "info"];
export const DEFAULT_MIN_PARTNER_SHARE = 0.14;
export const DEFAULT_MAX_WORDS = 420;
export const MIN_PARTNER_WORDS_PER_TURN = 6;

export const RULES = [
  {
    id: "missing-framing-question",
    severity: "error",
    next: "State one concrete framing question and its real stakes at the top of the script before the first lesson.",
    never: "Open with a topic tour or fact list with no question the audience needs answered.",
  },
  {
    id: "positional-lesson-slug",
    severity: "warning",
    next: 'Rename it to a descriptive semantic slug (such as "intro" or "why-caching-works") so inserting a lesson never shifts keys.',
    never: "Key lessons or audio caches by fragile numbers like m1, ep1, or lesson-2.",
  },
  {
    id: "raw-code-spoken",
    severity: "error",
    next: "Keep code, signatures, and tuples on screen and explain what they mean in plain spoken words.",
    never: "Ask a speaker or speech engine to read code punctuation, identifiers, or raw tuples aloud.",
  },
  {
    id: "unnatural-spoken-number",
    severity: "warning",
    next: 'Round to the magnitude the listener needs ("about three milliseconds", "nearly zero") and keep exact digits on screen.',
    never: "Read scientific notation, long decimals, or digit-by-digit decimals aloud.",
  },
  {
    id: "imbalanced-dialogue",
    severity: "warning",
    next: "Give the partner real work (voicing tempting misconceptions, testing predictions, or pushing back), or switch to a solo narrator.",
    never: "Keep a second speaker only for short straight-man prompts.",
  },
  {
    id: "overlong-micro-lesson",
    severity: "warning",
    next: "Split the lesson into two focused micro-lessons, one mental move each.",
    never: "Compress explanations or cut the small example just to fit under a word ceiling.",
  },
  {
    id: "cross-lane-leak",
    severity: "warning",
    next: "Make this lesson self-contained and present small examples plainly.",
    never: 'Defer understanding to another format, a lab, or call an example a "toy".',
  },
  {
    id: "invalid-screen-json",
    severity: "error",
    next: "Fix the JSON syntax so storyboard and animation tools can load it deterministically.",
    never: "Leave comments, trailing commas, unclosed fences, or pseudo-JSON inside a fenced json screen block.",
  },
];

const RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]));

export class Finding {
  constructor(filePath, line, column, severity, rule, message, text = "") {
    this.path = filePath;
    this.line = line;
    this.column = column;
    this.severity = severity;
    this.rule = rule;
    this.message = message;
    this.text = text;
  }

  format() {
    return `${this.path}:${this.line}:${this.column}: ${this.severity} [${this.rule}] ${this.message}`;
  }

  asObject() {
    return {
      path: this.path,
      line: this.line,
      column: this.column,
      severity: this.severity,
      rule: this.rule,
      message: this.message,
      text: this.text,
    };
  }
}

function makeFinding(filePath, line, column, ruleId, detail, text = "") {
  const rule = RULE_BY_ID.get(ruleId);
  const message = `${detail} Do: ${rule.next} Never: ${rule.never}`;
  return new Finding(filePath, line, column, rule.severity, rule.id, message, text);
}

const META_HEADINGS = new Set([
  "framing question", "the question", "question", "stakes", "question and stakes", "question & stakes",
  "cast", "voice", "voice guide", "audience", "outcomes", "outcomes and coverage", "outline", "overview",
  "lessons", "micro-lessons", "part 1 micro-lessons", "revision notes", "notes", "production notes",
  "references", "pronunciation", "pronunciation notes", "glossary", "summary",
]);

const NON_SPEAKER_LABELS = new Set([
  "framing question", "the question", "question", "question and stakes", "question & stakes", "stakes",
  "slug", "id", "title", "the one idea", "one idea", "idea", "terms", "hook", "cast", "audience",
  "goal", "objective", "outcomes", "duration", "runtime", "pacing", "status", "screen", "visual",
  "stage", "cue", "direction", "action", "note", "notes", "tip", "warning", "example", "result",
  "output", "input", "summary", "source", "verdict", "do", "never", "why", "location", "fix",
  "evidence", "map", "guides", "http", "https", "url", "rule", "file", "command", "pronunciation",
  "in code", "beat",
]);

const PLACEHOLDER_RE = /^(?:""|''|tbd|todo|\.\.\.|\[.*\]|-+)?$/i;
const FRAMING_LABEL_RE =
  /^\s*(?:>\s*)?(?:[-*]\s+)?(?:\*\*)?(?:framing\s+question|the\s+question|question\s*(?:&|and)\s*stakes|question)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i;
const FRAMING_HEADING_RE = /^#{2,3}\s+(?:framing\s+question|the\s+question|question\s*(?:&|and)\s*stakes)\b/i;
const SLUG_META_RE = /^\s*(?:[-*]\s+)?(?:\*\*)?(?:slug|lesson[_ -]?slug|lesson[_ -]?id)(?:\*\*)?\s*:\s*(?:\*\*)?\s*`?([^`\s]+)`?/i;
const POSITIONAL_SLUG_RE =
  /^(?:(?:m|ep|l|s)\d+|(?:lesson|part|module|micro-?lesson|episode|unit|scene)[\s_-]*#?\d+)$/i;
const DIALOGUE_RE =
  /^\s*(>\s*)?(?:\*\*([A-Za-z][A-Za-z0-9 .'-]{0,28}):\*\*|\*\*([A-Za-z][A-Za-z0-9 .'-]{0,28})\*\*\s*:|([A-Za-z][A-Za-z0-9 .'-]{0,28})\s*:)\s*(.+)$/;

const RAW_CODE_PATTERNS = [
  /\b[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+\b/,
  /\b[A-Za-z_][A-Za-z0-9_]*\([^)\n]*\)/,
  /\b[A-Za-z_][A-Za-z0-9_]*\[[^\]]+\]/,
  /\(\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)+\s*\)/,
  /(?:->|=>|::|===|!==|!=|&&|\|\|)/,
];

const UNNATURAL_NUMBER_PATTERNS = [
  /\b\d+(?:\.\d+)?[eE][+-]?\d+\b/,
  /(?<!\d\.)\b\d+\.\d{3,}\b(?!\.\d)/,
  /\bpoint\s+(?:oh\b|zero\s+(?:zero|oh)\b)/i,
];

const CROSS_LANE_PATTERNS = [
  /\b(?:see|in|check|read|from)\s+the\s+(?:chapter|book|article|video|recording|episode)\b/i,
  /\bas\s+the\s+(?:video|chapter|book|article)\s+(?:shows?|explains?|covers?|mentions?)\b/i,
  /\btoy\s+(?:example|model|cache|case|dataset|problem|version|demo|script)\b/i,
  /\b(?:in\s+this\s+lab|see\s+the\s+lab|(?:complete|do|try)\s+the\s+(?:lab|exercise|worksheet))\b/i,
];

const WORD_RE = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

export function countWords(text) {
  return (text.match(WORD_RE) ?? []).length;
}

const normalizeHeading = (raw) =>
  raw.trim().toLowerCase().replace(/[`*_]/g, "").replace(/[:—–-]+$/g, "").replace(/\s+/g, " ");

function isPositionalHeading(headingText) {
  const stripped = headingText.trim().replace(/^`([^`]+)`/, "$1").replace(/^lesson\s*:\s*/i, "");
  const head = stripped.split(/\s*(?::|—|–|\s-\s)\s*/)[0].trim().replace(/^`|`$/g, "");
  return POSITIONAL_SLUG_RE.test(head) ? head : null;
}

const stripQuoted = (text) => text.replace(/"[^"]*"|“[^”]*”/g, (m) => " ".repeat(m.length));

function parseDialogueLine(line) {
  if (/^\s*(?:[-*+]\s|\d+\.\s|#|\|)/.test(line)) return null;
  const match = DIALOGUE_RE.exec(line);
  if (!match) return null;
  const speaker = (match[2] ?? match[3] ?? match[4] ?? "").trim();
  const speech = match[5].trim();
  if (!speaker || !speech || speech.startsWith("//")) return null;
  if (NON_SPEAKER_LABELS.has(speaker.toLowerCase())) return null;
  return { speaker, key: speaker.toLowerCase(), speech, speechColumn: line.lastIndexOf(speech) + 1 };
}

/** Parse a lesson script into framing state, screen JSON blocks, headings, lessons, and turns. */
export function parseLessonScript(text) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let startLine = 0;
  let hasFramingQuestion = false;

  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i].trim() === "---") { startLine = i + 1; break; }
      const fm = /^\s*(?:framing_question|question)\s*:\s*(.*)$/i.exec(lines[i]);
      if (fm && fm[1].trim() && !PLACEHOLDER_RE.test(fm[1].trim())) hasFramingQuestion = true;
    }
  }

  const screenBlocks = [];
  const positionalHits = [];
  const lessons = [];
  const proseLines = [];
  let currentLesson = null;
  let inFence = false;
  let fenceChar = "";
  let fenceTag = "";
  let fenceStartLine = 0;
  let fenceLines = [];
  let awaitingFramingBody = false;

  for (let i = startLine; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const line = lines[i];

    const fence = /^\s*(`{3,}|~{3,})\s*([A-Za-z0-9_-]*)/.exec(line);
    if (fence) {
      if (!inFence) {
        inFence = true;
        fenceChar = fence[1][0];
        fenceTag = fence[2].toLowerCase();
        fenceStartLine = lineNo;
        fenceLines = [];
        continue;
      }
      if (fence[1][0] === fenceChar && line.trim().replace(/[`~]/g, "") === "") {
        if (fenceTag === "json" || fenceTag === "screen") {
          screenBlocks.push({ line: fenceStartLine, body: fenceLines.join("\n"), unclosed: false });
        }
        inFence = false;
        fenceTag = "";
        fenceLines = [];
        continue;
      }
    }
    if (inFence) { fenceLines.push(line); continue; }

    if (awaitingFramingBody) {
      if (/^\s*#/.test(line)) awaitingFramingBody = false;
      else if (line.trim() && !PLACEHOLDER_RE.test(line.trim())) {
        hasFramingQuestion = true;
        awaitingFramingBody = false;
      }
    }

    const framingLabel = FRAMING_LABEL_RE.exec(line);
    if (framingLabel && framingLabel[1].trim() && !PLACEHOLDER_RE.test(framingLabel[1].trim())) {
      hasFramingQuestion = true;
    }
    if (FRAMING_HEADING_RE.test(line)) awaitingFramingBody = true;

    const slugMeta = SLUG_META_RE.exec(line);
    if (slugMeta && POSITIONAL_SLUG_RE.test(slugMeta[1])) {
      positionalHits.push({ line: lineNo, column: line.indexOf(slugMeta[1]) + 1, slug: slugMeta[1], text: line });
    }

    const heading = /^(#{2,6})\s+(.+)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const title = heading[2].trim();
      const norm = normalizeHeading(title);
      if ((level === 2 || level === 3) && !/^beat\b/i.test(norm) && !META_HEADINGS.has(norm)) {
        const badSlug = isPositionalHeading(title);
        if (badSlug) positionalHits.push({ line: lineNo, column: line.indexOf(badSlug) + 1, slug: badSlug, text: line });
        currentLesson = { title, line: lineNo, turns: [] };
        lessons.push(currentLesson);
      }
      continue;
    }

    const turn = parseDialogueLine(line);
    if (turn) {
      if (!currentLesson) { currentLesson = { title: "script", line: 1, turns: [] }; lessons.push(currentLesson); }
      currentLesson.turns.push({ ...turn, line: lineNo, words: countWords(turn.speech), raw: line });
      continue;
    }

    if (currentLesson && line.trim() && !/^\s*(?:<!--|\|)/.test(line)) {
      proseLines.push({ line: lineNo, text: line });
    }
  }

  if (inFence && (fenceTag === "json" || fenceTag === "screen")) {
    screenBlocks.push({ line: fenceStartLine, body: fenceLines.join("\n"), unclosed: true });
  }

  return { hasFramingQuestion, screenBlocks, positionalHits, lessons, proseLines };
}

function inspectBalance(speakersMap, scopeLabel, line, filePath, minPartnerShare) {
  if (speakersMap.size < 2) return [];
  const ranked = [...speakersMap.values()].sort((a, b) => b.words - a.words);
  const totalWords = ranked.reduce((sum, s) => sum + s.words, 0);
  if (totalWords === 0) return [];
  const findings = [];
  for (const partner of ranked.slice(1)) {
    const share = partner.words / totalWords;
    const avg = partner.words / partner.turns;
    if (share < minPartnerShare || avg < MIN_PARTNER_WORDS_PER_TURN) {
      const detail = `Dialogue in ${scopeLabel} is imbalanced: ${partner.name} has ${(share * 100).toFixed(1)}% of spoken words (min ${(minPartnerShare * 100).toFixed(0)}%) and averages ${avg.toFixed(1)} words per turn (min ${MIN_PARTNER_WORDS_PER_TURN}).`;
      findings.push(makeFinding(filePath, line, 1, "imbalanced-dialogue", detail, partner.name));
    }
  }
  return findings;
}

function checkDialogueBalance(lessons, filePath, minPartnerShare) {
  const findings = [];
  const unitSpeakers = new Map();

  for (const lesson of lessons) {
    if (lesson.turns.length === 0) continue;
    const bySpeaker = new Map();
    for (const turn of lesson.turns) {
      for (const map of [bySpeaker, unitSpeakers]) {
        const entry = map.get(turn.key) ?? { name: turn.speaker, words: 0, turns: 0 };
        entry.words += turn.words;
        entry.turns += 1;
        map.set(turn.key, entry);
      }
    }
    findings.push(...inspectBalance(bySpeaker, `"${lesson.title}"`, lesson.line, filePath, minPartnerShare));
  }

  if (findings.length === 0) {
    findings.push(...inspectBalance(unitSpeakers, "this unit", lessons[0]?.line ?? 1, filePath, minPartnerShare));
  }
  return findings;
}

function firstMatch(text, patterns) {
  for (const regex of patterns) {
    const match = regex.exec(text);
    if (match) return match;
  }
  return null;
}

/** Run all eight deterministic lesson checks against a Markdown lesson script. */
export function checkLessonText(text, filePath = "<stdin>", options = {}) {
  const minPartnerShare = options.minPartnerShare ?? DEFAULT_MIN_PARTNER_SHARE;
  const maxWords = options.maxWords ?? DEFAULT_MAX_WORDS;
  const parsed = parseLessonScript(text);
  const findings = [];

  if (!parsed.hasFramingQuestion) {
    findings.push(makeFinding(filePath, 1, 1, "missing-framing-question", "Script has no top-level framing question or stakes block."));
  }

  for (const hit of parsed.positionalHits) {
    findings.push(makeFinding(filePath, hit.line, hit.column, "positional-lesson-slug", `Lesson uses positional key "${hit.slug}" instead of a semantic slug.`, hit.text));
  }

  for (const block of parsed.screenBlocks) {
    if (block.unclosed) {
      findings.push(makeFinding(filePath, block.line, 1, "invalid-screen-json", "Visual screen JSON block is missing its closing fence."));
      continue;
    }
    try { JSON.parse(block.body); } catch (err) {
      findings.push(makeFinding(filePath, block.line, 1, "invalid-screen-json", `Visual screen JSON block failed to parse (${err.message}).`, block.body.split("\n")[0] ?? ""));
    }
  }

  for (const lesson of parsed.lessons) {
    let lessonWords = 0;
    for (const turn of lesson.turns) {
      lessonWords += turn.words;
      const rawCode = firstMatch(turn.speech, RAW_CODE_PATTERNS);
      if (rawCode) findings.push(makeFinding(filePath, turn.line, turn.speechColumn + rawCode.index, "raw-code-spoken", `Spoken line contains raw code syntax "${rawCode[0]}".`, turn.raw));

      const badNum = firstMatch(turn.speech, UNNATURAL_NUMBER_PATTERNS);
      if (badNum) findings.push(makeFinding(filePath, turn.line, turn.speechColumn + badNum.index, "unnatural-spoken-number", `Spoken line reads unnatural numeric precision "${badNum[0]}".`, turn.raw));

      const leak = firstMatch(stripQuoted(turn.speech), CROSS_LANE_PATTERNS);
      if (leak) findings.push(makeFinding(filePath, turn.line, turn.speechColumn + leak.index, "cross-lane-leak", `Lesson leaks across formats or apologizes for its example ("${leak[0]}").`, turn.raw));
    }

    if (lessonWords > maxWords) {
      const minutes = (lessonWords / 150).toFixed(1);
      findings.push(makeFinding(filePath, lesson.line, 1, "overlong-micro-lesson", `Lesson "${lesson.title}" has ${lessonWords} spoken words (limit ${maxWords}, about ${minutes} min at 150 wpm).`, lesson.title));
    }
  }

  for (const prose of parsed.proseLines) {
    const leak = firstMatch(stripQuoted(prose.text), CROSS_LANE_PATTERNS);
    if (leak) findings.push(makeFinding(filePath, prose.line, leak.index + 1, "cross-lane-leak", `Lesson leaks across formats or apologizes for its example ("${leak[0]}").`, prose.text));
  }

  findings.push(...checkDialogueBalance(parsed.lessons, filePath, minPartnerShare));
  return findings.sort((a, b) => a.line - b.line || a.column - b.column || (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0));
}

// --- Self-test --------------------------------------------------------------

const CLEAN_BASELINE = [
  "# HTTP Caching",
  "",
  "**Framing question:** An HTTP cache cuts response latency from 420 ms to 6 ms, so why not cache every page forever?",
  "",
  "### intro: Fast answers and stale data",
  "",
  "```json",
  '{ "type": "statement", "title": "420 ms vs 6 ms", "highlight": "6 ms" }',
  "```",
  "",
  "> **Host:** Serving a cached page takes about six milliseconds instead of four hundred milliseconds from the database.",
  "> **Partner:** Then why would any site skip the cache? Keep every page stored for a week and save the database load.",
  "> **Host:** That breaks the moment an item sells out, because shoppers still see the old in-stock page from an hour ago.",
  "> **Partner:** So speed is only half the problem. We need a rule that tells the cache when a stored answer stops being safe.",
].join("\n");

const CLEAN_SOLO = [
  "**Framing question:** How does a lossy audio codec shrink a song tenfold without sounding broken?",
  "",
  "### intro: What your ear ignores",
  "",
  "> **Narrator:** Raw studio audio stores about ten megabytes per minute, yet a compressed track uses roughly one megabyte.",
  "> **Narrator:** A codec gets that reduction by dropping quiet tones masked by louder sounds happening at the same instant.",
].join("\n");

const SELF_TEST_CASES = [
  { rule: "missing-framing-question", bad: "### intro: Cache basics\n\n> **Narrator:** A cache stores responses in memory.\n", clean: CLEAN_BASELINE },
  { rule: "positional-lesson-slug", bad: "**Framing question:** Why do caches go stale?\n\n### m1: Cache hits\n\n> **Narrator:** A hit returns in six milliseconds.\n", clean: CLEAN_BASELINE },
  { rule: "raw-code-spoken", bad: "**Framing question:** Why do caches go stale?\n\n### intro: Lookup\n\n> **Narrator:** Call fetch_entry(key) on cache_map[0] with (1, 8, 21) -> hit.\n", clean: CLEAN_BASELINE },
  { rule: "unnatural-spoken-number", bad: "**Framing question:** Why do caches go stale?\n\n### intro: Drift\n\n> **Narrator:** Error rate is 2.67e-10 and threshold is one point oh oh oh.\n", clean: CLEAN_BASELINE },
  {
    rule: "imbalanced-dialogue",
    bad: "**Framing question:** Why do caches go stale?\n\n### intro: Headers\n\n> **Host:** Every HTTP response can include a cache control header setting a freshness lifetime in seconds so browsers and shared proxies know how long to reuse the response without asking the origin server again.\n> **Partner:** Right.\n> **Host:** Once that freshness timer expires, the client sends a conditional request carrying the entity tag from the first response so the origin replies not modified when nothing changed.\n> **Partner:** Makes sense.\n",
    clean: CLEAN_SOLO,
  },
  { rule: "overlong-micro-lesson", bad: `**Framing question:** Why do caches go stale?\n\n### intro: Crowded\n\n> **Narrator:** ${Array(430).fill("word").join(" ")}.\n`, clean: CLEAN_BASELINE },
  { rule: "cross-lane-leak", bad: "**Framing question:** Why do caches go stale?\n\n### intro: Keys\n\n> **Narrator:** As the chapter shows, this toy example skips headers, so finish it in this lab.\n", clean: CLEAN_BASELINE },
  { rule: "invalid-screen-json", bad: '**Framing question:** Why do caches go stale?\n\n### intro: Cue\n\n```json\n{ "type": "statement", }\n```\n\n> **Narrator:** The cache checks the timer.\n', clean: CLEAN_BASELINE },
];

export function selfTest() {
  const failures = [];
  for (const tc of SELF_TEST_CASES) {
    if (!checkLessonText(tc.bad, "<self-test-bad>").some((f) => f.rule === tc.rule)) {
      failures.push(`${tc.rule}: did not fire on failing fixture`);
    }
    if (checkLessonText(tc.clean, "<self-test-clean>").some((f) => f.rule === tc.rule)) {
      failures.push(`${tc.rule}: false-positived on clean fixture`);
    }
  }
  const cleanAll = checkLessonText(CLEAN_BASELINE, "<self-test-clean-all>");
  if (cleanAll.length > 0) failures.push(`clean baseline triggered: ${cleanAll.map((f) => f.rule).join(", ")}`);
  return failures;
}

// --- CLI --------------------------------------------------------------------

const USAGE = `usage: lesson_lint.mjs [-h] [--json] [--fail-on {error,warning,info,never}]
                       [--min-partner-share FLOAT] [--max-words INT]
                       [--self-test] [--version] FILE [FILE ...]`;

export function parseArgs(argv) {
  const args = { paths: [], json: false, failOn: "error", minPartnerShare: DEFAULT_MIN_PARTNER_SHARE, maxWords: DEFAULT_MAX_WORDS, selfTest: false };
  const failOns = [...SEVERITIES, "never"];
  const nextVal = (arg, flag, i) => {
    if (arg.startsWith(`${flag}=`)) return { value: arg.slice(flag.length + 1), step: 0 };
    if (i + 1 >= argv.length) throw new Error(`${flag} requires a value`);
    return { value: argv[i + 1], step: 1 };
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") return { help: true };
    if (arg === "--version") return { version: true };
    if (arg === "--self-test") { args.selfTest = true; continue; }
    if (arg === "--json") { args.json = true; continue; }
    if (arg === "--fail-on" || arg.startsWith("--fail-on=")) {
      const { value, step } = nextVal(arg, "--fail-on", i);
      i += step;
      if (!failOns.includes(value)) throw new Error(`invalid --fail-on value '${value}'`);
      args.failOn = value;
    } else if (arg === "--min-partner-share" || arg.startsWith("--min-partner-share=")) {
      const { value, step } = nextVal(arg, "--min-partner-share", i);
      i += step;
      const num = Number(value);
      if (!Number.isFinite(num) || num <= 0 || num >= 1) throw new Error(`--min-partner-share must be between 0 and 1 (got '${value}')`);
      args.minPartnerShare = num;
    } else if (arg === "--max-words" || arg.startsWith("--max-words=")) {
      const { value, step } = nextVal(arg, "--max-words", i);
      i += step;
      const num = Number(value);
      if (!Number.isInteger(num) || num < 1) throw new Error(`--max-words must be a positive integer (got '${value}')`);
      args.maxWords = num;
    } else if (arg.startsWith("--")) {
      throw new Error(`unrecognized argument: ${arg}`);
    } else {
      args.paths.push(arg);
    }
  }
  if (args.paths.length === 0 && !args.selfTest) throw new Error("missing required argument: FILE");
  return args;
}

export function main(argv = process.argv.slice(2)) {
  let args;
  try { args = parseArgs(argv); } catch (err) {
    process.stderr.write(`${USAGE}\nlesson_lint.mjs: error: ${err.message}\n`);
    return 2;
  }
  if (args.help) { process.stdout.write(`${USAGE}\n`); return 0; }
  if (args.version) { process.stdout.write(`lesson_lint.mjs ${VERSION}\n`); return 0; }
  if (args.selfTest) {
    const failures = selfTest();
    for (const f of failures) process.stdout.write(`FAIL ${f}\n`);
    process.stdout.write(failures.length === 0 ? `ok — ${SELF_TEST_CASES.length * 2} checks across ${RULES.length} rules\n` : `${failures.length} self-test checks failed\n`);
    return failures.length === 0 ? 0 : 1;
  }

  const findings = [];
  for (const target of args.paths) {
    let text;
    try { text = target === "-" ? fs.readFileSync(0, "utf-8") : fs.readFileSync(target, "utf-8"); } catch (err) {
      process.stderr.write(`lesson_lint.mjs: ${err.message}\n`);
      return 2;
    }
    findings.push(...checkLessonText(text, target === "-" ? "<stdin>" : target, { minPartnerShare: args.minPartnerShare, maxWords: args.maxWords }));
  }

  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, findings.filter((f) => f.severity === s).length]));
  if (args.json) {
    process.stdout.write(`${JSON.stringify({ version: VERSION, counts, findings: findings.map((f) => f.asObject()) }, null, 2)}\n`);
  } else {
    for (const f of findings) process.stdout.write(`${f.format()}\n`);
    process.stderr.write(`${findings.length} findings (${SEVERITIES.map((s) => `${counts[s]} ${s}`).join(", ")})\n`);
  }

  if (args.failOn === "never") return 0;
  const threshold = SEVERITIES.indexOf(args.failOn);
  return findings.some((f) => SEVERITIES.indexOf(f.severity) <= threshold) ? 1 : 0;
}

if (process.argv[1] && fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1])) {
  process.exitCode = main();
}
