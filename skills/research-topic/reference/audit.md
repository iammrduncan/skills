# `audit` — read-only research packet review

**Writes files?** No. `audit` is strictly read-only. Change nothing in the target file or workspace. Offer `build` or targeted edits only after presenting the report.

Requires Node.js 18 or newer, standard library only. Keep cwd at the user's project. If Node or `scripts/claim_lint.mjs` is absent, report the gap and stop before claiming machine checks ran. Do not silently substitute a manual read for the checker.

## Procedure

### 1. Identify the target

Confirm the research packet path (for example `research.md`). When given a directory, audit the Markdown research packets inside it.

### 2. Run the deterministic checker

Run `claim_lint.mjs` with `--fail-on never` so a single file's errors do not cut off a multi-file audit:

```bash
node <skill-dir>/scripts/claim_lint.mjs --fail-on never <file>...
node <skill-dir>/scripts/claim_lint.mjs --json --fail-on never <file>...
```

Exit `0` means no findings reached `--fail-on`. Exit `1` means findings reached the threshold. Exit `2` means an argument or file-read error; never treat exit `2` as clean.

| Rule | Severity | What it checks |
| --- | --- | --- |
| `missing-framing-question` | error | Missing Framing Question section or a question without concrete stakes |
| `missing-claim-ledger` | error | Missing Claim Ledger section or empty table |
| `invalid-claim-kind` | error | Ledger row with an empty or unrecognized claim kind |
| `placeholder-evidence` | error | `TBD`, `TODO`, `FIXME`, `<paste output>`, `[insert hash]`, `YYYY-MM-DD`, or `...output truncated...` |
| `unrecorded-run-provenance` | warning | `executed`, `observed`, or `measured-locally` claim lacking script/output fence, date, stack, or hash/command |
| `unpinned-primary-source` | warning | `stored` or `documented` URL or repo lacking a commit SHA, version tag, spec number, release date, or file hash |
| `missing-definitions` | warning | Missing or empty Shared Definitions / Glossary section |
| `missing-failure-counterexample` | info | Missing or empty Misconceptions / Failure Cases section |

Every message carries a `Do:` clause and a `Never:` clause. Report both the finding and the honest fix. Never suggest weakening a label or deleting a row to silence a warning.

### 3. Run the manual reproducibility and honesty audit

Read [claim-ledger.md](claim-ledger.md), then inspect the complete packet for defects a script cannot decide:

1. **Claim-kind honesty.** Check each row against its actual source. Flag a vendor blog post or marketing benchmark tagged `observed` or `measured-locally` (it must be `publisher-reported`). Flag a back-of-the-envelope formula tagged `observed` (it must be `calculated`).
2. **Source pinning.** Confirm cited URLs, libraries, and specs point to immutable revisions (commit SHA, release tag, spec number, release date, or local file SHA-256), not a floating `main` branch or undated web page.
3. **Reproducibility.** Check that every recorded script is complete, self-contained, and matches its claimed output. Flag references to ephemeral paths (`/tmp/...`, scratch folders), omitted imports, or truncated outputs.
4. **Failure-case proof.** Confirm the misconceptions section disproves at least one plausible wrong assumption with a real run or concrete counterexample, and that claims stay scoped to survive edge cases.
5. **Audience-splitting readiness.** Verify the framing question states concrete stakes, definitions use plain language, and the author handoff separates the general main path from optional `In code:` programmer depth.
6. **Forbidden claims.** Check whether tempting overclaims, conflated units (bits vs. bytes, configured max vs. observed usage), or untested extrapolations are called out explicitly.

### 4. Deliver a four-section report

Present four separate sections in this order:

1. **Machine findings** — exact command run, counts by severity (`error`, `warning`, `info`), and findings grouped by rule with line numbers.
2. **Manual judgement findings** — issues found in step 3, quoting the offending claim, ledger row, or section.
3. **Not checked** — what this audit could not verify (for example, external URLs not fetched, scripts not re-executed, or hardware benchmarks not reproduced).
4. **Verdict** — either *Ready for handoff within checked scope* (naming what was not checked) or *Needs revision* (listing blocking defects first).

Never report a packet verified or ready solely because `claim_lint.mjs` returned zero findings. Offer `build` or targeted fixes only after delivering the report.
