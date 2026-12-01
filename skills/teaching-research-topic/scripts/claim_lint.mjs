#!/usr/bin/env node
/**
 * claim_lint.mjs — deterministic structural and provenance checker for technical research packets.
 *
 *     node claim_lint.mjs research.md
 *     node claim_lint.mjs --json --fail-on warning research.md
 *     node claim_lint.mjs --self-test
 *
 * Node.js 18+ standard library only. Zero external dependencies. No install step.
 */

import fs from "node:fs";
import { fileURLToPath } from "node:url";

export const VERSION = "1.0.0";
export const SEVERITIES = ["error", "warning", "info"];
export const CLAIM_KINDS = [
  "stored",
  "executed",
  "observed",
  "measured-locally",
  "calculated",
  "documented",
  "publisher-reported",
  "inferred",
  "unknown",
];

const CLAIM_KIND_SET = new Set(CLAIM_KINDS);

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

const VALID_PACKET = `# Research packet: HTTP Cache-Control and Vary

## Framing question

Why does a single \`Vary: User-Agent\` header drop a CDN cache hit rate from 94% to under 8%?
Teams debug unexpected origin load spikes because each browser version splits the cache key.

## Claim ledger

| # | Claim | Kind | Source or run | Pin / date | Limits |
| --- | --- | --- | --- | --- | --- |
| 1 | \`max-age\` overrides \`Expires\` when both appear | documented | https://datatracker.ietf.org/doc/html/rfc9111 | RFC 9111 | HTTP/1.1+ caches |
| 2 | Two \`User-Agent\` strings produce two distinct keys | executed | \`cache_key.py\` | 2026-04-12 | Minimal key simulator |

## Shared definitions

- **Cache key**: The tuple of request fields a cache uses to decide whether a stored response matches.

## Runs and inspections

- Date: 2026-04-12
- Environment: Linux x86_64, Python 3.12.3
- Script SHA-256: \`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\`
- Command: \`python3 cache_key.py\`

\`\`\`python
print(len({("/a", "Chrome/120"), ("/a", "Chrome/121")}))
\`\`\`

\`\`\`text
2
\`\`\`

## Misconceptions and failure cases

- **Misconception**: \`Cache-Control: max-age=3600\` guarantees one origin request per hour.
- **Counterexample**: Adding \`Vary: User-Agent\` creates a separate entry per client header string.
`;

export const RULES = [
  {
    id: "missing-framing-question",
    severity: "error",
    message: "Packet lacks a Framing Question section stating one concrete question and its stakes.",
    next: "Add a `## Framing question` section with one concrete question and the stakes (a cost, size, failure, or surprise).",
    never: "Do not replace the question with a vague topic label or open with setup and hashes before stating why the reader cares.",
    fixtures: {
      fires: [
        VALID_PACKET.replace(/## Framing question[\s\S]*?(?=## Claim ledger)/, ""),
        VALID_PACKET.replace(/## Framing question[\s\S]*?(?=## Claim ledger)/, "## Framing question\n\nHow does caching work?\n\n"),
      ],
      passes: [VALID_PACKET],
    },
  },
  {
    id: "missing-claim-ledger",
    severity: "error",
    message: "Packet lacks a Claim Ledger section containing a populated Markdown table.",
    next: "Add a `## Claim ledger` section with a Markdown table mapping each claim to its kind, source or run, pin, and limits.",
    never: "Do not leave the ledger empty or scatter unindexed claims through narrative prose.",
    fixtures: {
      fires: [
        VALID_PACKET.replace(/## Claim ledger[\s\S]*?(?=## Shared definitions)/, ""),
        VALID_PACKET.replace(/## Claim ledger[\s\S]*?(?=## Shared definitions)/, "## Claim ledger\n\nNo table yet.\n\n"),
      ],
      passes: [VALID_PACKET],
    },
  },
  {
    id: "invalid-claim-kind",
    severity: "error",
    message: "Claim ledger row uses an empty or unrecognized claim kind.",
    next: `Set the Kind column to one of: ${CLAIM_KINDS.join(", ")}.`,
    never: "Do not invent vague labels such as `verified`, `confirmed`, or unscoped `measured`.",
    fixtures: {
      fires: [
        VALID_PACKET.replace("| documented |", "| verified |"),
        VALID_PACKET.replace("| executed |", "|  |"),
      ],
      passes: [VALID_PACKET],
    },
  },
  {
    id: "placeholder-evidence",
    severity: "error",
    message: "Unfilled placeholder or truncated output remains in the packet.",
    next: "Replace every placeholder with the real command, full verbatim output, and computed hash, or mark the claim `unknown`.",
    never: "Do not truncate recorded outputs or ship template markers in a finished packet.",
    fixtures: {
      fires: [
        VALID_PACKET.replace("2026-04-12", "TBD"),
        VALID_PACKET.replace("```text\n2\n```", "```text\n<paste output>\n```"),
        VALID_PACKET.replace("```text\n2\n```", "```text\n...output truncated...\n```"),
        VALID_PACKET.replace("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", "[insert hash]"),
      ],
      passes: [VALID_PACKET],
    },
  },
  {
    id: "unrecorded-run-provenance",
    severity: "warning",
    message: "Claim ledger includes executed, observed, or measured-locally claims without complete run provenance.",
    next: "Record the full script in a fenced code block, exact command or SHA-256 hash, verbatim output, run date (YYYY-MM-DD), and environment stack.",
    never: "Do not point only to a temporary scratch directory or assert a run happened without recording how to reproduce it.",
    fixtures: {
      fires: [
        VALID_PACKET.replace(/## Runs and inspections[\s\S]*?(?=## Misconceptions)/, "## Runs and inspections\n\nRan locally in a temp folder.\n\n"),
      ],
      passes: [
        VALID_PACKET,
        VALID_PACKET
          .replace("| 2 | Two `User-Agent` strings produce two distinct keys | executed | `cache_key.py` | 2026-04-12 | Minimal key simulator |\n", "")
          .replace(/## Runs and inspections[\s\S]*?(?=## Misconceptions)/, ""),
      ],
    },
  },
  {
    id: "unpinned-primary-source",
    severity: "warning",
    message: "A stored or documented claim cites a URL or repository without a commit SHA, version tag, release date, or file hash.",
    next: "Pin every external source to a commit SHA, release tag, specification number, release date, or file SHA-256 hash.",
    never: "Do not cite a floating `main` branch or unversioned live docs page without recording its revision or hash.",
    fixtures: {
      fires: [
        VALID_PACKET
          .replace("https://datatracker.ietf.org/doc/html/rfc9111 | RFC 9111", "https://example.org/docs/caching | live docs")
          .replace("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", "none")
          .replace("Python 3.12.3", "Python"),
      ],
      passes: [VALID_PACKET],
    },
  },
  {
    id: "missing-definitions",
    severity: "warning",
    message: "Packet lacks a Shared Definitions or Glossary section for downstream authors.",
    next: "Add a `## Shared definitions` section with short plain-language definitions that downstream authors reuse verbatim.",
    never: "Do not leave core terms undefined or let separate sections invent conflicting wording for the same concept.",
    fixtures: {
      fires: [VALID_PACKET.replace(/## Shared definitions[\s\S]*?(?=## Runs and inspections)/, "")],
      passes: [VALID_PACKET],
    },
  },
  {
    id: "missing-failure-counterexample",
    severity: "info",
    message: "Packet lacks a Misconceptions or Failure Cases section documenting a real counterexample.",
    next: "Add a `## Misconceptions and failure cases` section showing at least one plausible wrong assumption and the counterexample that disproves it.",
    never: "Do not skip edge cases or invent a hypothetical failure you did not verify.",
    fixtures: {
      fires: [VALID_PACKET.replace(/## Misconceptions and failure cases[\s\S]*/, "")],
      passes: [VALID_PACKET],
    },
  },
];

const RULES_BY_ID = new Map(RULES.map((r) => [r.id, r]));

function emit(filePath, line, column, ruleId, detail, text = "") {
  const rule = RULES_BY_ID.get(ruleId);
  if (!rule) throw new Error(`unknown rule: ${ruleId}`);
  const msg = `${detail || rule.message} Do: ${rule.next} Never: ${rule.never}`;
  return new Finding(filePath, line, column, rule.severity, rule.id, msg, text);
}

// --- Markdown structure helpers ---------------------------------------------

function parseDocument(rawText) {
  const text = rawText.replace(/\r\n/g, "\n");
  const lines = text.split("\n");
  const inFence = new Array(lines.length).fill(false);
  const codeBlocks = [];
  const headings = [];

  let startIndex = 0;
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i].trim() === "---") { startIndex = i + 1; break; }
    }
  }

  let openFence = null;
  for (let i = startIndex; i < lines.length; i += 1) {
    const line = lines[i];
    const fence = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fence) {
      const marker = fence[1];
      if (!openFence) {
        openFence = { char: marker[0], len: marker.length, startLine: i + 1, nonEmpty: false };
        inFence[i] = true;
        continue;
      }
      if (marker[0] === openFence.char && marker.length >= openFence.len && /^\s*(`{3,}|~{3,})\s*$/.test(line)) {
        inFence[i] = true;
        codeBlocks.push({ startLine: openFence.startLine, endLine: i + 1, nonEmpty: openFence.nonEmpty });
        openFence = null;
        continue;
      }
    }
    if (openFence) {
      inFence[i] = true;
      if (line.trim().length > 0) openFence.nonEmpty = true;
      continue;
    }
    const heading = /^\s*(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading) headings.push({ level: heading[1].length, title: heading[2].trim(), line: i + 1, index: i });
  }
  if (openFence) codeBlocks.push({ startLine: openFence.startLine, endLine: lines.length, nonEmpty: openFence.nonEmpty });

  for (let h = 0; h < headings.length; h += 1) {
    let endIndex = lines.length;
    for (let next = h + 1; next < headings.length; next += 1) {
      if (headings[next].level <= headings[h].level) { endIndex = headings[next].index; break; }
    }
    headings[h].endIndex = endIndex;
  }
  return { text, lines, inFence, codeBlocks, headings };
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|") && !trimmed.endsWith("\\|")) trimmed = trimmed.slice(0, -1);
  const cells = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed[i] === "\\" && trimmed[i + 1] === "|") { current += "|"; i += 1; }
    else if (trimmed[i] === "|") { cells.push(current.trim()); current = ""; }
    else current += trimmed[i];
  }
  cells.push(current.trim());
  return cells;
}

const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/;

function parseTablesInRange(doc, startIndex, endIndex) {
  const tables = [];
  for (let i = startIndex; i < endIndex - 1; ) {
    if (doc.inFence[i] || doc.inFence[i + 1]) { i += 1; continue; }
    if (doc.lines[i].includes("|") && TABLE_SEP_RE.test(doc.lines[i + 1])) {
      const headers = splitTableRow(doc.lines[i]);
      const rows = [];
      let r = i + 2;
      while (r < endIndex && !doc.inFence[r] && doc.lines[r].trim().length > 0 && doc.lines[r].includes("|")) {
        rows.push({ line: r + 1, raw: doc.lines[r], cells: splitTableRow(doc.lines[r]) });
        r += 1;
      }
      tables.push({ headerLine: i + 1, headers, rows });
      i = r;
      continue;
    }
    i += 1;
  }
  return tables;
}

function sectionHasContent(doc, startIndex, endIndex) {
  for (const t of parseTablesInRange(doc, startIndex, endIndex)) {
    if (t.rows.some((r) => r.cells.some((c) => c.length > 0))) return true;
  }
  for (let i = startIndex; i < endIndex; i += 1) {
    if (doc.inFence[i]) continue;
    const line = doc.lines[i].trim();
    if (!line || /^#{1,6}\s+/.test(line) || TABLE_SEP_RE.test(line)) continue;
    if (line.includes("|") && i + 1 < endIndex && TABLE_SEP_RE.test(doc.lines[i + 1])) continue;
    if (line.includes("|") && splitTableRow(line).every((c) => c.length === 0)) continue;
    if (line.length >= 10) return true;
  }
  return false;
}

// --- Rule checks ------------------------------------------------------------

const FRAMING_HEADING_RE = /\b(?:framing|core|research|central|guiding|chapter|lesson|topic)\s+question\b/i;
const STAKES_CUE_RE =
  /\b(?:stakes?|why (?:it matters|readers? care|care)|cost|risk|mistake|fail(?:s|ure|ed)?|outage|stall|slow|bug|break|breaks|loss|lose|waste|wrong|surprise|size|bytes|kb|mb|gb|ms|seconds?|minutes?|hours?|impact|penalty|overhead|amplification|miss(?:es)?|drop|collapse|load|spike)\b|\d+%|\$\d/i;

function checkFramingQuestion(doc, filePath) {
  const section = doc.headings.find((h) => FRAMING_HEADING_RE.test(h.title));
  if (!section) return [emit(filePath, 1, 1, "missing-framing-question")];
  const body = [];
  for (let i = section.index + 1; i < section.endIndex; i += 1) {
    if (doc.inFence[i]) continue;
    const line = doc.lines[i].trim();
    if (line && !/^#{1,6}\s+/.test(line)) body.push(line);
  }
  const prose = body.join(" ").trim();
  const sentences = (prose.match(/[.!?](?:\s|$)/g) ?? []).length;
  if (prose.length < 15 || !prose.includes("?")) {
    return [emit(filePath, section.line, 1, "missing-framing-question", "Framing question section must contain a concrete question and its stakes.", doc.lines[section.index])];
  }
  if (sentences < 2 && !STAKES_CUE_RE.test(prose)) {
    return [emit(filePath, section.line, 1, "missing-framing-question", "Framing question states a question without concrete stakes explaining why the reader cares.", prose)];
  }
  return [];
}

const LEDGER_HEADING_RE = /\bclaim\s+ledger\b/i;
const KIND_COL_RE = /\b(?:claim\s*kind|kind|evidence\s*(?:class|kind))\b/i;

function analyzeClaimLedger(doc, filePath) {
  const findings = [];
  const rows = [];
  const section = doc.headings.find((h) => LEDGER_HEADING_RE.test(h.title));
  if (!section) {
    findings.push(emit(filePath, 1, 1, "missing-claim-ledger"));
    return { findings, rows };
  }
  const tables = parseTablesInRange(doc, section.index + 1, section.endIndex).filter((t) => t.rows.length > 0);
  if (tables.length === 0) {
    findings.push(emit(filePath, section.line, 1, "missing-claim-ledger", "Claim ledger section has no populated Markdown table.", doc.lines[section.index]));
    return { findings, rows };
  }
  for (const table of tables) {
    const kindCol = table.headers.findIndex((h) => KIND_COL_RE.test(h));
    if (kindCol < 0) {
      findings.push(emit(filePath, table.headerLine, 1, "invalid-claim-kind", "Claim ledger table has no Kind column.", doc.lines[table.headerLine - 1]));
      continue;
    }
    for (const row of table.rows) {
      const rawKind = row.cells[kindCol] ?? "";
      const kind = rawKind.replace(/[`*_~]/g, "").trim().toLowerCase();
      rows.push({ line: row.line, raw: row.raw, cells: row.cells, kind });
      if (!CLAIM_KIND_SET.has(kind)) {
        const label = kind ? `"${rawKind}"` : "(empty)";
        const col = rawKind ? Math.max(1, row.raw.indexOf(rawKind) + 1) : 1;
        findings.push(emit(filePath, row.line, col, "invalid-claim-kind", `Unrecognized claim kind ${label} in Claim ledger row.`, row.raw));
      }
    }
  }
  return { findings, rows };
}

const PLACEHOLDER_CHECKS = [
  [/<(?:paste|insert|fill|replace|your)\b[^>\n]*>/gi, "angle-bracket placeholder"],
  [/\[(?:insert|paste|placeholder|todo|tbd|your)\b[^\]\n]*\]/gi, "bracketed placeholder"],
  [/(?:\.\.\.|…)\s*(?:output\s+)?(?:truncated|omitted|snipped)\s*(?:\.\.\.|…)?/gi, "truncated output marker"],
  [/\b(?:TODO|FIXME)\b/g, "unfinished marker"],
  [/\bTBD\b/gi, "TBD marker"],
  [/\bYYYY-MM-DD\b/g, "template date"],
];

function checkPlaceholders(doc, filePath) {
  const findings = [];
  for (let i = 0; i < doc.lines.length; i += 1) {
    const line = doc.lines[i];
    const spans = [];
    for (const [regex, label] of PLACEHOLDER_CHECKS) {
      for (const hit of line.matchAll(regex)) {
        const start = hit.index;
        const end = start + hit[0].length;
        if (spans.some(([s, e]) => start < e && end > s)) continue;
        spans.push([start, end]);
        findings.push(emit(filePath, i + 1, start + 1, "placeholder-evidence", `Found ${label} "${hit[0]}".`, hit[0]));
      }
    }
  }
  return findings;
}

const RUNTIME_KINDS = new Set(["executed", "observed", "measured-locally"]);
const ISO_DATE_RE = /\b20\d{2}-\d{2}-\d{2}\b/;
const ENV_STACK_RE =
  /\b(?:environment|stack|machine|host|os|kernel|cpu|runtime|platform|linux|macos|darwin|windows|arm64|x86_64|aarch64|node\.?js|node\s+v?\d|python\s*3?\.\d|sqlite\s*3?\.\d|go\s+\d|rustc?\s+\d|gcc\s+\d|clang\s+\d)\b/i;
const COMMAND_OR_HASH_RE = /\b[0-9a-f]{64}\b|\bsha-?256\b|\bcommand\s*:|^\s*\$\s+\S+/im;

function checkRunProvenance(doc, ledgerRows, filePath) {
  const runtimeRow = ledgerRows.find((r) => RUNTIME_KINDS.has(r.kind));
  if (!runtimeRow) return [];
  const missing = [];
  if (!doc.codeBlocks.some((b) => b.nonEmpty)) missing.push("fenced script or output block");
  if (!ISO_DATE_RE.test(doc.text)) missing.push("run date (YYYY-MM-DD)");
  if (!ENV_STACK_RE.test(doc.text)) missing.push("environment or software stack");
  if (!COMMAND_OR_HASH_RE.test(doc.text)) missing.push("exact command or SHA-256 hash");
  if (missing.length === 0) return [];
  return [emit(filePath, runtimeRow.line, 1, "unrecorded-run-provenance", `Claim ledger has "${runtimeRow.kind}" claims, but packet is missing run provenance: ${missing.join(", ")}.`, runtimeRow.raw)];
}

const PRIMARY_KINDS = new Set(["stored", "documented"]);
const SOURCE_URL_OR_REPO_RE = /https?:\/\/\S+|\b(?:github|gitlab|bitbucket)\.\w+\/\S+|\brepo(?:sitory)?\b/i;
const PACKET_PIN_RE =
  /\b[0-9a-f]{40}\b|\b[0-9a-f]{64}\b|\b(?:commit|rev|revision|sha-?256|sha1|digest|hash)\s*[:=#`]?\s*[0-9a-f]{7,64}\b|\/(?:blob|tree|commit)\/[0-9a-f]{7,40}\b|\bv\d+\.\d+(?:\.\d+)?(?:-[\w.-]+)?\b|\b(?:version|ver|tag|release)\s*[:=#`]?\s*v?\d+\.\d+(?:\.\d+)?\b|\bRFC\s*\d{3,5}\b|\bISO(?:\/IEC)?\s*\d{3,5}\b|\b(?:released|published|release\s+date|dated|as\s+of|pinned|verified)\s*[:=]?\s*20\d{2}-\d{2}-\d{2}\b/i;

function checkPinnedPrimarySources(doc, ledgerRows, filePath) {
  const candidates = ledgerRows.filter((r) => PRIMARY_KINDS.has(r.kind) && SOURCE_URL_OR_REPO_RE.test(r.raw));
  if (candidates.length === 0 || PACKET_PIN_RE.test(doc.text)) return [];
  return candidates
    .filter((row) => !ISO_DATE_RE.test(row.raw))
    .map((row) => emit(filePath, row.line, 1, "unpinned-primary-source", `Row with kind "${row.kind}" cites a URL or repository without a commit SHA, version tag, release date, or file hash.`, row.raw));
}

const DEFINITIONS_HEADING_RE = /\b(?:definitions?|glossary|vocabulary|terms?)\b/i;
const DEFINITIONS_BOLD_RE = /^\s*\*\*[^*\n]*\b(?:definitions?|glossary|vocabulary)\b[^*\n]*\*\*/i;

function checkDefinitions(doc, filePath) {
  const section = doc.headings.find((h) => DEFINITIONS_HEADING_RE.test(h.title));
  if (section) {
    return sectionHasContent(doc, section.index + 1, section.endIndex)
      ? []
      : [emit(filePath, section.line, 1, "missing-definitions", "Definitions section has no defined terms.", doc.lines[section.index])];
  }
  for (let i = 0; i < doc.lines.length; i += 1) {
    if (!doc.inFence[i] && DEFINITIONS_BOLD_RE.test(doc.lines[i])) {
      const nextHeading = doc.headings.find((h) => h.index > i);
      if (sectionHasContent(doc, i + 1, nextHeading ? nextHeading.index : doc.lines.length)) return [];
    }
  }
  return [emit(filePath, 1, 1, "missing-definitions")];
}

const FAILURE_HEADING_RE = /\b(?:misconceptions?|failure|counterexamples?|edge\s+cases?|traps?|what\s+breaks|diagnostic\s+cases?)\b/i;

function checkFailureCounterexample(doc, filePath) {
  const section = doc.headings.find((h) => FAILURE_HEADING_RE.test(h.title));
  if (!section) return [emit(filePath, 1, 1, "missing-failure-counterexample")];
  return sectionHasContent(doc, section.index + 1, section.endIndex)
    ? []
    : [emit(filePath, section.line, 1, "missing-failure-counterexample", "Misconceptions or failure-cases section is empty.", doc.lines[section.index])];
}

// --- Entrypoints ------------------------------------------------------------

export function checkText(text, filePath = "<input>") {
  const doc = parseDocument(text);
  const { findings: ledgerFindings, rows: ledgerRows } = analyzeClaimLedger(doc, filePath);
  return [
    ...checkFramingQuestion(doc, filePath),
    ...ledgerFindings,
    ...checkPlaceholders(doc, filePath),
    ...checkRunProvenance(doc, ledgerRows, filePath),
    ...checkPinnedPrimarySources(doc, ledgerRows, filePath),
    ...checkDefinitions(doc, filePath),
    ...checkFailureCounterexample(doc, filePath),
  ].sort((a, b) => a.line - b.line || a.column - b.column || (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0));
}

export function selfTest() {
  const failures = [];
  for (const rule of RULES) {
    rule.fixtures.fires.forEach((sample, i) => {
      if (!checkText(sample, "<self-test>").some((f) => f.rule === rule.id)) {
        failures.push(`${rule.id}: expected finding on fires[${i}]`);
      }
    });
    rule.fixtures.passes.forEach((sample, i) => {
      if (checkText(sample, "<self-test>").some((f) => f.rule === rule.id)) {
        failures.push(`${rule.id}: unexpected finding on passes[${i}]`);
      }
    });
  }
  return failures;
}

const USAGE = `usage: claim_lint.mjs [-h] [--json] [--fail-on {error,warning,info,never}]
                      [--self-test] [--version] FILE [FILE ...]

Check a technical research packet for structural, claim-ledger, and provenance gaps.

positional arguments:
  FILE                  research packet file to check, or "-" for stdin

options:
  -h, --help            show this help message and exit
  --json                write findings as JSON
  --fail-on {error,warning,info,never}
                        lowest severity that exits with status 1 (default: error)
  --self-test           verify every rule fires on bad input and stays quiet on good input
  --version             show program version and exit`;

export function parseArgs(argv) {
  const args = { paths: [], json: false, failOn: "error", selfTest: false };
  const failOns = [...SEVERITIES, "never"];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") return { help: true };
    if (arg === "--version") return { version: true };
    if (arg === "--self-test") args.selfTest = true;
    else if (arg === "--json") args.json = true;
    else if (arg === "--fail-on" || arg.startsWith("--fail-on=")) {
      args.failOn = arg.includes("=") ? arg.slice(10) : argv[++i];
      if (!failOns.includes(args.failOn)) {
        throw new Error(`argument --fail-on: invalid choice '${args.failOn}' (choose from ${failOns.join(", ")})`);
      }
    } else if (arg.startsWith("--")) {
      throw new Error(`unrecognized argument: ${arg}`);
    } else {
      args.paths.push(arg);
    }
  }
  if (args.paths.length === 0 && !args.selfTest) throw new Error("the following arguments are required: FILE");
  return args;
}

export function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (exc) {
    process.stderr.write(`${USAGE}\nclaim_lint.mjs: error: ${exc.message}\n`);
    return 2;
  }
  if (args.help) { process.stdout.write(`${USAGE}\n`); return 0; }
  if (args.version) { process.stdout.write(`claim_lint.mjs ${VERSION}\n`); return 0; }
  if (args.selfTest) {
    const failures = selfTest();
    for (const failure of failures) process.stdout.write(`FAIL ${failure}\n`);
    const total = RULES.reduce((n, r) => n + r.fixtures.fires.length + r.fixtures.passes.length, 0);
    process.stdout.write(failures.length === 0 ? `ok — ${total} examples across ${RULES.length} rules\n` : `${failures.length} of ${total} examples failed\n`);
    return failures.length === 0 ? 0 : 1;
  }

  const findings = [];
  for (const target of args.paths) {
    let text;
    try {
      text = target === "-" ? fs.readFileSync(0, "utf-8") : fs.readFileSync(target, "utf-8");
    } catch (exc) {
      process.stderr.write(`claim_lint.mjs: ${exc.message}\n`);
      return 2;
    }
    findings.push(...checkText(text, target === "-" ? "<stdin>" : target));
  }

  const counts = Object.fromEntries(SEVERITIES.map((s) => [s, findings.filter((f) => f.severity === s).length]));
  if (args.json) {
    process.stdout.write(`${JSON.stringify({ version: VERSION, counts, findings: findings.map((f) => f.asObject()) }, null, 2)}\n`);
  } else {
    for (const finding of findings) process.stdout.write(`${finding.format()}\n`);
    process.stderr.write(`${findings.length} findings (${SEVERITIES.map((s) => `${counts[s]} ${s}`).join(", ")})\n`);
  }
  if (args.failOn === "never") return 0;
  const threshold = SEVERITIES.indexOf(args.failOn);
  return findings.some((f) => SEVERITIES.indexOf(f.severity) <= threshold) ? 1 : 0;
}

if (process.argv[1] && fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(process.argv[1])) {
  process.exitCode = main();
}
