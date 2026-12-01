/**
 * Tests for skills/teaching-research-topic.
 *
 *   npm run test:unit
 *
 * Every rule in claim_lint.mjs must be shown capable of firing on bad input
 * and staying quiet on clean input, with actionable Do:/Never: guidance and
 * predictable CLI exit codes.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  CLAIM_KINDS,
  RULES,
  VERSION,
  checkText,
  parseArgs,
  selfTest,
} from "../../skills/teaching-research-topic/scripts/claim_lint.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const SKILL = path.join(REPO, "skills", "teaching-research-topic");
const SCRIPT = path.join(SKILL, "scripts", "claim_lint.mjs");
const FIXTURES = path.join(HERE, "..", "eval", "suites", "teaching-research-topic", "fixtures");
const DRAFT_FIXTURE = path.join(FIXTURES, "draft-research.md");
const SOLID_FIXTURE = path.join(FIXTURES, "solid-research.md");

const CLEAN_PACKET = `# Research packet: DNS TTL propagation

## Framing question

Why does a DNS A-record update still send traffic to the old server for 60 minutes?
Teams hit cutover outages when resolvers keep serving cached records until TTL expires.

## Claim ledger

| # | Claim | Kind | Source or run | Pin / date | Limits |
| --- | --- | --- | --- | --- | --- |
| 1 | Resolvers cache resource records up to their TTL in seconds | documented | https://datatracker.ietf.org/doc/html/rfc1035 | RFC 1035 | Authoritative positive answers |
| 2 | A 3600-second TTL spans 60 minutes | calculated | \`3600 / 60 = 60\` | 2026-04-10 | Exact unit conversion |
| 3 | Simulated cache serves the stale address at t=1800s and refreshes at t=3601s | executed | \`ttl_sim.py\` | 2026-04-10 | Single-resolver model |

## Shared definitions

- **TTL (Time to Live)**: The maximum number of seconds a resolver may reuse a cached DNS answer before querying upstream again.

## Runs and inspections

- Date: 2026-04-10
- Environment: Linux x86_64, Python 3.12.3
- SHA-256: \`a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e\`
- Command: \`python3 ttl_sim.py\`

\`\`\`python
ttl = 3600
print(1800 < ttl, 3601 < ttl)
\`\`\`

\`\`\`text
True False
\`\`\`

## Misconceptions and failure cases

| Plausible wrong belief | Why it feels reasonable | Real counterexample | Accurate model |
| --- | --- | --- | --- |
| Lowering TTL right before cutover clears old caches immediately | The authoritative server shows the new short TTL | Resolvers that cached the old 3600s record wait until it expires | Lower TTL at least one full old-TTL window before cutover |
`;

const rulesFired = (text: string): string[] => checkText(text, "packet.md").map((f) => f.rule);

describe("claim_lint rules", () => {
  it("passes its built-in self-test across all rules", () => {
    assert.deepEqual(selfTest(), []);
  });

  for (const rule of RULES) {
    it(`${rule.id} fires on every failing fixture with Do: and Never: guidance`, () => {
      assert.ok(rule.fixtures.fires.length > 0, `${rule.id} has no failing fixtures`);
      for (const sample of rule.fixtures.fires) {
        const hits = checkText(sample, "packet.md").filter((f) => f.rule === rule.id);
        assert.ok(hits.length > 0, `${rule.id} did not fire`);
        for (const hit of hits) {
          assert.ok(hit.line >= 1, `${rule.id} line must be 1-based`);
          assert.ok(hit.column >= 1, `${rule.id} column must be 1-based`);
          assert.match(hit.message, /Do: /, `${rule.id} missing Do: clause`);
          assert.match(hit.message, /Never: /, `${rule.id} missing Never: clause`);
        }
      }
    });

    it(`${rule.id} stays quiet on every passing fixture`, () => {
      assert.ok(rule.fixtures.passes.length > 0, `${rule.id} has no passing fixtures`);
      for (const sample of rule.fixtures.passes) {
        const hits = checkText(sample, "packet.md").filter((f) => f.rule === rule.id);
        assert.deepEqual(hits, [], `${rule.id} unexpectedly fired`);
      }
    });
  }

  it("returns zero findings on a clean packet", () => {
    assert.deepEqual(checkText(CLEAN_PACKET, "clean.md"), []);
  });

  it("accepts all nine claim kinds including backtick-wrapped labels", () => {
    assert.equal(CLAIM_KINDS.length, 9);
    for (const kind of CLAIM_KINDS) {
      const text = CLEAN_PACKET.replace("| calculated |", `| \`${kind}\` |`);
      const kindErrors = checkText(text, "packet.md").filter((f) => f.rule === "invalid-claim-kind");
      assert.deepEqual(kindErrors, [], `valid kind "${kind}" was rejected`);
    }
  });

  it("rejects unscoped measured, verified, empty kinds, and tables without a Kind column", () => {
    for (const bad of ["measured", "verified", "confirmed", ""]) {
      const text = CLEAN_PACKET.replace("| calculated |", `| ${bad} |`);
      assert.ok(rulesFired(text).includes("invalid-claim-kind"), `expected invalid-claim-kind for "${bad}"`);
    }
    const noKindCol = CLEAN_PACKET.replace(
      "| # | Claim | Kind | Source or run | Pin / date | Limits |",
      "| # | Claim | Notes | Source or run | Pin / date | Limits |",
    );
    assert.ok(rulesFired(noKindCol).includes("invalid-claim-kind"));
  });

  it("catches placeholder markers with exact line and column without double-counting bracketed TBD", () => {
    const samples: [string, string][] = [
      ["TBD", "TBD"],
      ["TODO", "TODO"],
      ["FIXME", "FIXME"],
      ["<paste output>", "<paste output>"],
      ["[insert hash]", "[insert hash]"],
      ["...output truncated...", "...output truncated..."],
      ["YYYY-MM-DD", "YYYY-MM-DD"],
    ];
    for (const [token, expected] of samples) {
      const doc = CLEAN_PACKET.replace("True False", token);
      const hits = checkText(doc, "packet.md").filter((f) => f.rule === "placeholder-evidence");
      assert.equal(hits.length, 1, `expected 1 placeholder finding for ${token}`);
      assert.equal(hits[0]?.text, expected);
      assert.equal(hits[0]?.column, 1);
    }
    const bracketed = CLEAN_PACKET.replace("True False", "[TBD]");
    const hits = checkText(bracketed, "packet.md").filter((f) => f.rule === "placeholder-evidence");
    assert.equal(hits.length, 1, "[TBD] should not double-report");
  });

  it("flags unrecorded run provenance only when runtime claim kinds are present", () => {
    const missingRuns = CLEAN_PACKET.replace(/## Runs and inspections[\s\S]*?(?=## Misconceptions)/, "");
    assert.ok(rulesFired(missingRuns).includes("unrecorded-run-provenance"));

    const staticOnly = missingRuns.replace(
      "| 3 | Simulated cache serves the stale address at t=1800s and refreshes at t=3601s | executed | `ttl_sim.py` | 2026-04-10 | Single-resolver model |\n",
      "",
    );
    assert.ok(!rulesFired(staticOnly).includes("unrecorded-run-provenance"));
  });

  it("flags unpinned external docs URLs and accepts commit SHAs, version tags, or release dates", () => {
    const unpinned = CLEAN_PACKET
      .replace("https://datatracker.ietf.org/doc/html/rfc1035 | RFC 1035", "https://example.org/dns-guide | live page")
      .replace("a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e", "not-hashed")
      .replace("Python 3.12.3", "Python");
    assert.ok(rulesFired(unpinned).includes("unpinned-primary-source"));

    const withVersion = unpinned.replace("live page", "v2.4.1");
    assert.ok(!rulesFired(withVersion).includes("unpinned-primary-source"));

    const withCommit = unpinned.replace("live page", "commit 9f3c2a1b");
    assert.ok(!rulesFired(withCommit).includes("unpinned-primary-source"));

    const withDate = unpinned.replace("live page", "2025-11-04");
    assert.ok(!rulesFired(withDate).includes("unpinned-primary-source"));
  });

  it("detects empty definitions and empty misconception tables", () => {
    const emptyDefs = CLEAN_PACKET.replace(
      /## Shared definitions[\s\S]*?(?=## Runs and inspections)/,
      "## Shared definitions\n\n| Term | Meaning |\n| --- | --- |\n\n",
    );
    assert.ok(rulesFired(emptyDefs).includes("missing-definitions"));

    const emptyFail = CLEAN_PACKET.replace(
      /## Misconceptions and failure cases[\s\S]*/,
      "## Misconceptions and failure cases\n\n| Belief | Counterexample |\n| --- | --- |\n",
    );
    assert.ok(rulesFired(emptyFail).includes("missing-failure-counterexample"));
  });
});

describe("eval fixtures match checker contract", () => {
  it("solid-research.md passes claim_lint cleanly", () => {
    const text = fs.readFileSync(SOLID_FIXTURE, "utf-8");
    assert.deepEqual(checkText(text, SOLID_FIXTURE), []);
  });

  it("draft-research.md triggers structural, placeholder, provenance, and pinning findings", () => {
    const text = fs.readFileSync(DRAFT_FIXTURE, "utf-8");
    const fired = new Set(checkText(text, DRAFT_FIXTURE).map((f) => f.rule));
    for (const expected of [
      "invalid-claim-kind",
      "placeholder-evidence",
      "unrecorded-run-provenance",
      "unpinned-primary-source",
      "missing-definitions",
      "missing-failure-counterexample",
    ]) {
      assert.ok(fired.has(expected), `draft-research.md did not trigger ${expected}`);
    }
  });
});

describe("claim_lint CLI", () => {
  it("supports --self-test, --version, and --help", () => {
    const st = spawnSync(process.execPath, [SCRIPT, "--self-test"], { encoding: "utf-8" });
    assert.equal(st.status, 0, st.stdout + st.stderr);
    assert.match(st.stdout, /^ok /);

    const ver = spawnSync(process.execPath, [SCRIPT, "--version"], { encoding: "utf-8" });
    assert.equal(ver.status, 0, ver.stderr);
    assert.equal(ver.stdout.trim(), `claim_lint.mjs ${VERSION}`);

    const help = spawnSync(process.execPath, [SCRIPT, "--help"], { encoding: "utf-8" });
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /usage: claim_lint\.mjs/);
  });

  it("returns exit 0 on clean packet, exit 1 on errors, and honors --fail-on and --json", () => {
    const clean = spawnSync(process.execPath, [SCRIPT, "--json", SOLID_FIXTURE], { encoding: "utf-8" });
    assert.equal(clean.status, 0, clean.stderr);
    const cleanJson = JSON.parse(clean.stdout) as { version: string; counts: Record<string, number>; findings: unknown[] };
    assert.equal(cleanJson.version, VERSION);
    assert.deepEqual(cleanJson.counts, { error: 0, warning: 0, info: 0 });
    assert.deepEqual(cleanJson.findings, []);

    const draftErr = spawnSync(process.execPath, [SCRIPT, "--json", DRAFT_FIXTURE], { encoding: "utf-8" });
    assert.equal(draftErr.status, 1, draftErr.stderr);
    const draftJson = JSON.parse(draftErr.stdout) as { counts: { error: number; warning: number; info: number } };
    assert.ok(draftJson.counts.error > 0);
    assert.ok(draftJson.counts.warning > 0);
    assert.ok(draftJson.counts.info > 0);

    const draftNever = spawnSync(process.execPath, [SCRIPT, "--fail-on", "never", DRAFT_FIXTURE], { encoding: "utf-8" });
    assert.equal(draftNever.status, 0, draftNever.stderr);
  });

  it("distinguishes warning and info thresholds via stdin (-)", () => {
    const warningOnly = CLEAN_PACKET.replace(/## Shared definitions[\s\S]*?(?=## Runs and inspections)/, "");
    const infoOnly = CLEAN_PACKET.replace(/## Misconceptions and failure cases[\s\S]*/, "");

    assert.equal(
      spawnSync(process.execPath, [SCRIPT, "--fail-on", "error", "-"], { input: warningOnly, encoding: "utf-8" }).status,
      0,
    );
    assert.equal(
      spawnSync(process.execPath, [SCRIPT, "--fail-on", "warning", "-"], { input: warningOnly, encoding: "utf-8" }).status,
      1,
    );
    assert.equal(
      spawnSync(process.execPath, [SCRIPT, "--fail-on", "warning", "-"], { input: infoOnly, encoding: "utf-8" }).status,
      0,
    );
    assert.equal(
      spawnSync(process.execPath, [SCRIPT, "--fail-on", "info", "-"], { input: infoOnly, encoding: "utf-8" }).status,
      1,
    );
  });

  it("exits 2 on bad arguments or missing files", () => {
    assert.throws(() => parseArgs([]), /FILE/);
    assert.throws(() => parseArgs(["--bogus"]), /unrecognized/);
    assert.throws(() => parseArgs(["--fail-on", "critical", "a.md"]), /invalid choice/);

    const missing = spawnSync(process.execPath, [SCRIPT, "/nonexistent/research.md"], { encoding: "utf-8" });
    assert.equal(missing.status, 2);

    const badFlag = spawnSync(process.execPath, [SCRIPT, "--fail-on=fatal", SOLID_FIXTURE], { encoding: "utf-8" });
    assert.equal(badFlag.status, 2);
  });

  it("runs from a copied directory containing spaces with no install step", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "claim lint copy "));
    const copy = path.join(dir, "claim_lint.mjs");
    fs.copyFileSync(SCRIPT, copy);
    try {
      const res = spawnSync(process.execPath, [copy, "--self-test"], { cwd: dir, encoding: "utf-8" });
      assert.equal(res.status, 0, res.stdout + res.stderr);
      assert.match(res.stdout, /^ok /);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
