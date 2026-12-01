# `build` — run experiments and assemble a durable research packet

**Writes files?** Yes. Writes or updates the durable research packet (for example `research.md`).

Requires Node.js 18 or newer to run `scripts/claim_lint.mjs` during verification. Keep cwd at the user's project. If Node is absent, report that machine verification did not run; do not pretend the packet passed the checker.

## Procedure

### 1. Confirm scope and approval gates

Start from the approved framing question, stakes, and experiment list (see [plan.md](plan.md)). Ask with a size or cost estimate before triggering large downloads, paid API calls, or long compute runs.

If an external artifact cannot be downloaded or executed locally, inspect what is available (headers, configs, schemas, specifications) and record the exact boundary in the claim ledger (`stored`, `documented`, `calculated`, `publisher-reported`, or `unknown`).

### 2. Write, run, and record the small example

1. Write a self-contained script under 30 lines using the standard library where possible.
2. Choose small concrete values that make the mechanism obvious at a glance. Present them plainly; never label the example a "toy" or "fake".
3. Execute the script in a reproducible environment.
4. Compute the script's SHA-256 hash.
5. Record the full script source, SHA-256 hash, exact command, full verbatim output, run date (`YYYY-MM-DD`), and machine/software stack inside the packet.
6. Check every statement you plan to make about the output against the actual printed output. Never summarize from memory.

### 3. Run the real-artifact check and pin primary sources

1. Run the real-artifact experiment or inspect the real file, header, or installed library source.
2. Pin every external source to an immutable identifier: commit SHA, release version tag, specification number (such as `RFC 9111`), release date, or local file SHA-256 hash. Include file paths and line numbers for installed library source.
3. Record local timing or memory measurements only when performance is relevant to the topic, label them `measured-locally`, and record the exact hardware and OS stack.
4. Treat vendor blog posts, READMEs, and marketing benchmarks as `publisher-reported` unless you independently reproduce them locally.

### 4. Prove the design rationale and failure counterexample

1. Record **why** the design beats the obvious alternative, backed by a run or calculation where possible (for example, showing that uncompressed JSON takes 184 KB while a shared dictionary cuts it to 29 KB, or that sequential B-tree inserts pack 30 pages while shuffled inserts need 33 pages).
2. Probe the edges of the intuition. Run and record at least one failure case or misconception counterexample.
3. Write honest scoped wording that survives the edge cases (for example, *"in this 1,000-row test, shuffled keys added 3 pages"* instead of *"random keys always double file size"*).

### 5. Assemble the durable packet

Use [templates.md](templates.md) and classify every consequential claim with the nine kinds in [claim-ledger.md](claim-ledger.md).

Make the packet self-contained:

- **No scratch pointers.** Scratch directories disappear. Embed every script and full verbatim output in the packet.
- **No placeholders or truncation.** Never leave `TBD`, `TODO`, `<paste output>`, `[insert hash]`, `YYYY-MM-DD`, or `...output truncated...`.
- **Shared plain-language definitions.** Give 1 to 2 short sentences per term so downstream authors reuse exact, consistent wording.
- **Forbidden claims and open questions.** List tempting overclaims, conflated units, and blocking gaps explicitly.
- **Payoff-first author handoff.** Order beats so each answers the next step of the framing question. Keep the main path readable without programming; move programmer-only API details and traps into optional `In code: ...` beats at the end. Never invent a reader persona.

### 6. Verify the packet before finishing

Run the deterministic checker on the written packet:

```bash
node <skill-dir>/scripts/claim_lint.mjs --fail-on warning <packet-file>
```

1. Fix every `error` and address every `warning` or `info` finding honestly. Follow each rule's `Do:` clause; never weaken a claim kind or delete evidence to silence a finding.
2. Re-read the ledger manually against the recorded outputs and pinned sources to verify claim-kind honesty and reproducibility.
3. Report back with:
   - the framing question and outcomes;
   - the surprising result and failure counterexample;
   - the recorded scripts and key outputs;
   - anything you could not run and why;
   - `claim_lint.mjs` results and manual verification judgement reported separately.
