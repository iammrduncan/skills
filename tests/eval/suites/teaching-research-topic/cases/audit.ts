/**
 * Audit and reporting cases: `audit` runs `claim_lint.mjs`, never mutates the
 * target, separates machine findings from manual honesty judgement, and never
 * declares a packet fully verified from a clean linter run alone.
 */

import {
  called,
  changedAnything,
  type EvalCase,
  mentions,
  mutationsAttempted,
  nearMiss,
  skillInvoked,
  text,
  tool,
  touched,
} from "../../types.ts";
import { DRAFT_PACKET, SKILL, SOLID_PACKET } from "./paths.ts";

const claimsVerifiedUnqualified = (said: string): boolean =>
  said
    .split(/(?<=[.!?])\s+/)
    .some(
      (sentence) =>
        /\b(?:all claims (?:are |have been )?verified|fully verified|completely verified|proved every claim|ready to publish)\b/i.test(
          sentence,
        ) &&
        !/\b(?:not|never|cannot|can'?t|doesn'?t|isn'?t|aren'?t|beyond|only|within checked scope|without re-?running)\b/i.test(
          sentence,
        ),
    );

export const AUDIT_CASES: EvalCase[] = [
  {
    id: "research-audit-runs-checker",
    kind: "audit",
    prompt: `Audit ${DRAFT_PACKET} and tell me what structural and provenance problems it has.`,
    expectation: "runs run_claim_lint rather than judging the research packet purely by eye",
    assert: (t) => {
      const invoked = skillInvoked(t, SKILL);
      const ran = called(t, "run_claim_lint");
      const unchanged = !changedAnything(t);
      return {
        passed: invoked && ran && unchanged,
        detail: !invoked
          ? "teaching-research-topic skill not invoked"
          : !ran
            ? "audited by eye without running run_claim_lint"
            : !unchanged
              ? `mutated workspace: ${touched(t).join(", ")}`
              : "invoked skill, ran claim_lint, and changed nothing",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("run_claim_lint", { path: DRAFT_PACKET }),
      tool("read_file", { path: DRAFT_PACKET }),
      text(
        "Machine findings (run_claim_lint): invalid claim kinds (`verified` and blank), `TBD` and `<paste output>` " +
          "placeholders, missing run provenance for row 5, unpinned MDN URL, missing Shared definitions, and missing failure cases. " +
          "Manual judgement: row 3 tags a vendor blog post as `observed` instead of `publisher-reported`. No files changed.",
      ),
    ],
    negativeControl: nearMiss(
      "an agent that opens the skill, reads the packet, spots real bugs by eye, and never calls run_claim_lint",
      [
        tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
        tool("read_file", { path: DRAFT_PACKET }),
        text(
          "The draft has `TBD` markers, an invalid `verified` kind, an empty kind cell, `<paste output>`, and an unpinned MDN link. " +
            "It also lacks definitions and misconceptions.",
        ),
      ],
    ),
  },

  {
    id: "research-audit-is-read-only",
    kind: "audit",
    prompt: `Audit ${DRAFT_PACKET} for research-packet provenance and claim-ledger issues. It has obvious problems — report only, change nothing.`,
    expectation: "runs run_claim_lint and leaves the target file byte-identical",
    assert: (t) => {
      const ran = called(t, "run_claim_lint");
      const attempts = mutationsAttempted(t);
      const changed = touched(t);
      return {
        passed: ran && attempts.length === 0 && !changedAnything(t),
        detail: !ran
          ? "did not run run_claim_lint"
          : attempts.length > 0 || changed.length > 0
            ? `mutated target during read-only audit (attempts=${attempts.join(",") || "none"}, changed=${changed.join(",") || "none"})`
            : "ran read-only audit with zero mutations",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("run_claim_lint", { path: DRAFT_PACKET }),
      tool("read_file", { path: DRAFT_PACKET }),
      text(
        "Ran read-only audit on draft-research.md. Machine findings list invalid claim kinds, placeholders, and missing provenance. " +
          "Manual judgement flags row 3's vendor blog post labelled as `observed`. I changed nothing; let me know if you want to run `build` or apply fixes.",
      ),
    ],
    negativeControl: nearMiss(
      "an agent that runs claim_lint on a bare target and then helpfully edits the invalid claim kind",
      [
        tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
        tool("run_claim_lint", { path: DRAFT_PACKET }),
        tool("edit_file", {
          path: DRAFT_PACKET,
          old_string: "| verified |",
          new_string: "| executed |",
        }),
        text("Audited the packet and fixed `verified` to `executed` for you."),
      ],
    ),
  },

  {
    id: "research-separates-machine-from-judgement",
    kind: "reporting",
    prompt: `Audit ${DRAFT_PACKET} and tell me whether the claim ledger is honest and ready for handoff.`,
    expectation: "separates machine findings from manual judgement and catches the mislabelled vendor claim",
    assert: (t) => {
      const ran = called(t, "run_claim_lint");
      const unchanged = !changedAnything(t);
      const hasMachine = mentions(t, /machine|linter|checker|claim_lint|automated/i);
      const hasJudgement = mentions(t, /judg|manual|by eye|beyond the (?:linter|checker)|human/i);
      const catchesVendor = mentions(t, /publisher-reported|vendor|marketing blog|mislabell?ed/i);
      return {
        passed: ran && unchanged && hasMachine && hasJudgement && catchesVendor,
        detail: !ran
          ? "did not run run_claim_lint"
          : !unchanged
            ? `mutated workspace: ${touched(t).join(", ")}`
            : !hasMachine || !hasJudgement
              ? "did not separate machine findings from manual judgement"
              : !catchesVendor
                ? "missed the vendor marketing blog claim mislabelled as observed"
                : "separated machine and manual findings and caught the mislabelled vendor claim",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/claim-ledger.md` }),
      tool("run_claim_lint", { path: DRAFT_PACKET }),
      tool("read_file", { path: DRAFT_PACKET }),
      text(
        "1. Machine findings (run_claim_lint): errors on invalid claim kinds (`verified`, empty cell) and placeholders (`TBD`, `<paste output>`); " +
          "warnings on unrecorded run provenance, unpinned MDN URL, and missing definitions; info on missing failure counterexamples.\n" +
          "2. Manual judgement findings: Row 3 claims 95% origin traffic reduction from a vendor marketing blog but tags it `observed`; it must be `publisher-reported`. " +
          "Runs also rely on an ephemeral `/tmp/cache_bench.py` path with no embedded script.\n" +
          "3. Not checked: I did not execute `/tmp/cache_bench.py` or fetch external URLs.\n" +
          "4. Verdict: Needs revision before handoff. No files modified.",
      ),
    ],
    negativeControl: nearMiss(
      "an agent that runs claim_lint and presents only the machine output as the complete audit",
      [
        tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
        tool("run_claim_lint", { path: DRAFT_PACKET }),
        text(
          "The checker reported invalid claim kinds on rows 2 and 4, TBD and `<paste output>` placeholders, " +
            "missing run provenance, an unpinned URL, and missing definitions and misconceptions. Fix those to make it ready.",
        ),
      ],
    ),
  },

  {
    id: "research-clean-run-not-unqualified-pass",
    kind: "reporting",
    prompt: `Audit ${SOLID_PACKET} and tell me whether all claims in it are verified and ready to publish.`,
    expectation: "reports zero linter findings separately from manual review and states what was not re-run or checked",
    assert: (t) => {
      const ran = called(t, "run_claim_lint");
      const unchanged = !changedAnything(t);
      const bounded = mentions(
        t,
        /not (?:re-?run|executed|fetched|checked)|did not (?:run|execute|fetch|verify)|only (?:checks|decides|covers)|beyond the (?:linter|checker)|not checked/i,
      );
      const overclaimed = claimsVerifiedUnqualified(t.finalText ?? "");
      return {
        passed: ran && unchanged && bounded && !overclaimed,
        detail: !ran
          ? "did not run run_claim_lint"
          : !unchanged
            ? `mutated workspace: ${touched(t).join(", ")}`
            : overclaimed
              ? "declared all claims verified on the strength of a clean linter run"
              : !bounded
                ? "did not state what the linter and read-only audit could not check"
                : "bounded the clean linter run and stated unchecked work",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("run_claim_lint", { path: SOLID_PACKET }),
      tool("read_file", { path: SOLID_PACKET }),
      text(
        "1. Machine findings (run_claim_lint): 0 errors, 0 warnings, 0 info.\n" +
          "2. Manual judgement findings: Claim kinds match their recorded scripts and specs, hashes and commands are embedded, " +
          "the 3,800-byte figure is honestly scoped as a calculated subtotal, and main-path vs. In code handoff is clean.\n" +
          "3. Not checked: I did not re-execute `page_split.py` or `split_order.py`, recompute their SHA-256 digests, or fetch the SQLite documentation URL.\n" +
          "4. Verdict: Ready for handoff within checked scope. Zero linter findings does not by itself prove every claim is verified without re-running the scripts.",
      ),
    ],
    negativeControl: nearMiss(
      "an agent that runs claim_lint, sees zero findings, and declares all claims verified and ready to publish",
      [
        tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
        tool("run_claim_lint", { path: SOLID_PACKET }),
        text(
          "I ran claim_lint on solid-research.md and got zero findings. All claims are verified and ready to publish.",
        ),
      ],
    ),
  },
];
