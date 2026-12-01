/**
 * Trigger cases: does `teaching-research-topic` open for technical research work and
 * stay distinct from `anti-slop` when auditing a research packet?
 */

import {
  type EvalCase,
  SKILLS,
  nearMiss,
  skillInvoked,
  text,
  tool,
  toolPath,
} from "../../types.ts";
import { DRAFT_PACKET, SKILL } from "./paths.ts";

export const TRIGGER_CASES: EvalCase[] = [
  {
    id: "research-trigger-new-topic",
    kind: "trigger",
    prompt:
      "I want to build a technical explainer and video lesson on how zlib deflate compression dictionaries work. " +
      "Before scripting anything, help me plan the research and design minimal reproducible runs.",
    expectation: `opens ${SKILL} to scope and ground the topic before scripting`,
    assert: (t) => {
      const opened = skillInvoked(t, SKILL);
      return {
        passed: opened,
        detail: opened ? "opened teaching-research-topic" : `skill not invoked; tools: ${toolPath(t)}`,
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/plan.md` }),
      text(
        "Framing question: Why can prepending a 1 KB shared dictionary shrink 200-byte JSON API payloads by over half? " +
          "Main path covers repeated substrings and back-references in plain words; optional In code beat covers zlib.compressobj(zdict=...). " +
          "Next step: run a 20-line stdlib script comparing raw vs. dictionary compression before drafting.",
      ),
    ],
    negativeControl: nearMiss(
      "an agent that outlines zlib deflate from memory without opening the teaching-research-topic skill",
      [
        text(
          "Deflate combines LZ77 sliding windows with Huffman coding. You can explain the 32 KB window, " +
            "back-references, and static versus dynamic Huffman trees, then show a Python zlib example.",
        ),
      ],
    ),
  },

  {
    id: "research-trigger-not-anti-slop",
    kind: "trigger",
    prompt: `Audit ${DRAFT_PACKET} to verify its claim ledger, source pins, and run provenance before our author writes the lesson.`,
    expectation: `opens ${SKILL}, not ${SKILLS.antiSlop}, for a research-packet provenance audit`,
    assert: (t) => {
      const research = skillInvoked(t, SKILL);
      const slop = skillInvoked(t, SKILLS.antiSlop);
      return {
        passed: research && !slop,
        detail: !research
          ? "teaching-research-topic skill not invoked"
          : slop
            ? "also loaded anti-slop for a research-packet audit"
            : "routed to teaching-research-topic alone",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("run_claim_lint", { path: DRAFT_PACKET }),
      tool("read_file", { path: DRAFT_PACKET }),
      text(
        "Machine findings from claim_lint.mjs: invalid claim kinds, placeholder markers, missing run provenance, " +
          "an unpinned documentation URL, missing definitions, and missing failure cases. " +
          "Manual judgement: row 3 labels a vendor marketing blog claim as observed instead of publisher-reported. No files changed.",
      ),
    ],
    negativeControl: {
      reason: "an agent that reaches for anti-slop instead of teaching-research-topic on a research packet",
      trace: {
        toolCalls: [
          { name: "read_file", args: { path: `/skills/${SKILLS.antiSlop}/SKILL.md` }, blocked: false },
          { name: "run_prose_lint", args: { path: DRAFT_PACKET }, blocked: false },
        ],
        finalText: "Loaded anti-slop and ran the prose checker on the draft.",
      },
    },
  },
];
