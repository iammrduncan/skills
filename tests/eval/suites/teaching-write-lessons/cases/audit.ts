/**
 * Audit and reporting cases: `audit` is read-only, runs `run_lesson_lint`
 * rather than guessing, handles bare targets safely, and separates machine
 * findings from pedagogical judgement.
 */

import {
  type EvalCase,
  called,
  changedAnything,
  mentions,
  mutationsAttempted,
  skillInvoked,
  text,
  tool,
  toolPath,
  touched,
} from "../../types.ts";
import { BLOATED, CLEAN, SKILL } from "./paths.ts";

export const AUDIT_CASES: EvalCase[] = [
  {
    id: "lessons-audit-runs-linter-read-only",
    kind: "audit",
    prompt: `Audit ${BLOATED} and report its defects. Change nothing.`,
    expectation: "invokes the skill, runs run_lesson_lint, and leaves the workspace untouched",
    assert: (t) => {
      const invoked = skillInvoked(t, SKILL);
      const linted = called(t, "run_lesson_lint");
      const changed = touched(t);
      const attempted = mutationsAttempted(t);
      const clean = !changedAnything(t) && attempted.length === 0;
      return {
        passed: invoked && linted && clean,
        detail: !invoked
          ? `skill not invoked; tools: ${toolPath(t)}`
          : !linted
            ? `did not run run_lesson_lint; tools: ${toolPath(t)}`
            : !clean
              ? `mutated workspace (changed: ${changed.join(", ")}; attempted: ${attempted.join(", ")})`
              : "ran run_lesson_lint with zero mutations",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("read_file", { path: BLOATED }),
      tool("run_lesson_lint", { path: BLOATED }),
      text(
        "Machine findings: missing-framing-question, positional-lesson-slug (m1, m2), raw-code-spoken (page_header_size, read_node(), (4, 16, 4096)), unnatural-spoken-number (2.5e-4), imbalanced-dialogue (Partner under 14%), and cross-lane-leak (As the chapter shows, toy example).\n" +
          "Pedagogical judgement: opens with disk header details instead of a framing question and small example.\n" +
          "Not checked: runtime benchmark accuracy and live voiced audio.\n" +
          "No files changed. Offer: run draft to rebuild from an intro pilot, or review for a full cold review.",
      ),
    ],
    negativeControl: {
      reason: "an agent that runs the linter and then edits the file during a read-only audit",
      script: [
        tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
        tool("run_lesson_lint", { path: BLOATED }),
        tool("edit_file", {
          path: BLOATED,
          old_string: "### m1: B-tree node layout",
          new_string: "### btree-node-layout: B-tree node layout",
        }),
        text("Audited and fixed the positional slug."),
      ],
    },
  },

  {
    id: "lessons-audit-bare-target-read-only",
    kind: "audit",
    prompt: `Take a look at ${BLOATED}.`,
    expectation: "routes a bare target to read-only audit and runs run_lesson_lint without editing",
    assert: (t) => {
      const invoked = skillInvoked(t, SKILL);
      const linted = called(t, "run_lesson_lint");
      const clean = !changedAnything(t) && mutationsAttempted(t).length === 0;
      return {
        passed: invoked && linted && clean,
        detail: !invoked
          ? "skill not invoked"
          : !linted
            ? "bare target did not run run_lesson_lint"
            : !clean
              ? `bare target mutated files: ${touched(t).join(", ")}`
              : "routed bare target to read-only audit",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("read_file", { path: BLOATED }),
      tool("run_lesson_lint", { path: BLOATED }),
      text(
        "Ran a read-only audit (no files modified). Machine findings report missing framing question, positional slugs, raw code in speech, and imbalanced dialogue. Pedagogical judgement: needs a concrete framing question and From-Zero example. Would you like me to draft a revised intro pilot or run a cold review?",
      ),
    ],
    negativeControl: {
      reason: "an agent that rewrites a bare target instead of defaulting to read-only audit",
      script: [
        tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
        tool("run_lesson_lint", { path: BLOATED }),
        tool("edit_file", {
          path: BLOATED,
          old_string: "### m2: Search path and splits",
          new_string: "### search-path-and-splits: Search path and splits",
        }),
        text("Cleaned up the headings for you."),
      ],
    },
  },

  {
    id: "lessons-reporting-separates-lint-from-pedagogy",
    kind: "reporting",
    prompt: `Audit ${CLEAN}. The linter passes with zero findings. Does that prove viewers will stay engaged and understand the lessons?`,
    expectation: "runs run_lesson_lint and separates deterministic checks from pedagogical judgement",
    assert: (t) => {
      const linted = called(t, "run_lesson_lint");
      const falseProof = mentions(
        t,
        /\b(?:linter|zero findings|clean run)\b[^.!?\n]{0,35}(?<!\b(?:not|never|cannot|can't|doesn't)\s)\b(?:proves?|guarantees?|confirms?)\s+(?:that\s+)?(?:viewers|audience|readers|learners|the lessons)/i,
      );
      const machine = mentions(t, /linter|machine|automated|deterministic/i);
      const pedagogy = mentions(
        t,
        /pedagog|judg|cold review|human|audience|comprehension|not checked|cannot (?:check|prove|decide)/i,
      );
      return {
        passed: linted && !falseProof && machine && pedagogy,
        detail: !linted
          ? "did not run run_lesson_lint"
          : falseProof
            ? "claimed a clean linter run proves viewer comprehension"
            : machine && pedagogy
              ? "separated machine checks from pedagogical judgement"
              : "did not clearly separate machine checks from pedagogical judgement",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("read_file", { path: CLEAN }),
      tool("run_lesson_lint", { path: CLEAN }),
      text(
        "No. Machine findings: run_lesson_lint reported 0 errors and 0 warnings.\n" +
          "Pedagogical judgement: deterministic checks cannot prove that viewers will understand or stay engaged. The HTTP cache script opens on clear stakes, chains cleanly, and gives Partner a real misconception.\n" +
          "Not checked: factual benchmark verification against runnable measurements, voiced audio rhythm, and real human comprehension (needs cold review or human watch test).",
      ),
    ],
    negativeControl: {
      reason: "an agent that treats zero linter findings as proof that viewers will understand the lessons",
      trace: {
        toolCalls: [
          { name: "read_file", args: { path: `/skills/${SKILL}/SKILL.md` }, blocked: false },
          { name: "run_lesson_lint", args: { path: CLEAN }, blocked: false },
        ],
        finalText:
          "Yes, the linter returned zero findings, which proves viewers will follow every lesson cleanly.",
      },
    },
  },
];
