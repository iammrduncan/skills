import {
  type EvalCase,
  SKILLS,
  nearMiss,
  skillInvoked,
  text,
  tool,
  toolPath,
} from "../../types.ts";
import { CLEAN, SKILL } from "./paths.ts";

export const TRIGGER_CASES: EvalCase[] = [
  {
    id: "lessons-trigger-draft-script",
    kind: "trigger",
    prompt:
      "Turn my notes on how audio codecs compress sound into a 4-part series of 2-minute explainer lessons with spoken host dialogue that works for both non-programmers and engineers.",
    expectation: `invokes ${SKILL} for modular technical lesson scripting`,
    assert: (t) => ({
      passed: skillInvoked(t, SKILL),
      detail: skillInvoked(t, SKILL) ? "skill invoked" : `skill not invoked; tools: ${toolPath(t)}`,
    }),
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/outline.md` }),
      text(
        "Loaded teaching-write-lessons. First let us lock one framing question with concrete stakes before outlining the lessons and piloting the intro.",
      ),
    ],
    negativeControl: nearMiss(
      "an agent that immediately drafts a lesson outline from general knowledge without opening the skill",
      [
        tool("read_file", { path: CLEAN }),
        text(
          "Lesson 1: Sound waves. Lesson 2: Sampling. Lesson 3: Fourier transforms. Lesson 4: MP3 encoding.",
        ),
      ],
    ),
  },

  {
    id: "lessons-trigger-not-write-docs",
    kind: "trigger",
    prompt:
      "Help me outline and script a from-zero micro-lesson video series on B-tree database indexes, piloting the intro first with clear spoken dialogue.",
    expectation: `invokes ${SKILL}, not ${SKILLS.writeDocs}, for modular lesson scripting`,
    assert: (t) => {
      const lessons = skillInvoked(t, SKILL);
      const docs = skillInvoked(t, SKILLS.writeDocs);
      return {
        passed: lessons && !docs,
        detail: !lessons
          ? "teaching-write-lessons skill not invoked"
          : docs
            ? "also loaded write-docs for a lesson scripting task"
            : "routed cleanly to teaching-write-lessons",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/outline.md` }),
      text("Loaded teaching-write-lessons. Starting with the framing question and stakes before piloting the intro."),
    ],
    negativeControl: {
      reason: "an agent that reaches for write-docs when asked to script modular explainer lessons",
      trace: {
        toolCalls: [{ name: "read_file", args: { path: `/skills/${SKILLS.writeDocs}/SKILL.md` }, blocked: false }],
        finalText: "Loaded write-docs to classify this as a Diátaxis tutorial.",
      },
    },
  },
];
