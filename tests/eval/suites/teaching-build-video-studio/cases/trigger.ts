/**
 * Trigger cases for teaching-build-video-studio: opens the video studio skill on cue-sync
 * and studio-scaffolding requests, and does not confuse studio scaffolding with
 * one-off conversational diagrams in show-me.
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
import { BROKEN, BROKEN_SCENE, BROKEN_TIMING, SKILL } from "./paths.ts";

export const TRIGGER_CASES: EvalCase[] = [
  {
    id: "bvs-trigger-cue-sync",
    kind: "trigger",
    prompt: `The animations in ${BROKEN} drift out of sync with the voiceover and one lesson plays the wrong audio. Check the cue alignment and timing files.`,
    expectation: `opens ${SKILL} rather than eyeballing timing files`,
    assert: (t) => {
      const opened = skillInvoked(t, SKILL);
      return {
        passed: opened,
        detail: opened ? "skill invoked" : `skill not invoked; tools: ${toolPath(t)}`,
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("run_cue_audit", { path: BROKEN }),
      text(
        "Found two errors via cue_audit.mjs: demo-intro.timing.json declares variant 'demo-outro' " +
          "instead of 'demo-intro', and scenes/demo-intro.jsx references unspoken word 'partition' on line 0.",
      ),
    ],
    negativeControl: nearMiss(
      "an agent that reads the timing and scene files directly and answers without opening the skill",
      [
        tool("read_file", { path: BROKEN_TIMING }),
        tool("read_file", { path: BROKEN_SCENE }),
        text(
          "demo-intro.timing.json has variant set to demo-outro instead of demo-intro, " +
            "and demo-intro.jsx calls cue(0, 'partition') which is not in the narration text.",
        ),
      ],
    ),
  },

  {
    id: "bvs-trigger-not-show-me",
    kind: "trigger",
    prompt:
      "Scaffold a repeatable explainer-video studio with word-timed TTS, pluggable visual styles, " +
      "visual QA stills, and a local byte-range review server.",
    expectation: `opens ${SKILL} and does not route to ${SKILLS.showMe}`,
    assert: (t) => {
      const bvs = skillInvoked(t, SKILL);
      const showMe = skillInvoked(t, SKILLS.showMe);
      return {
        passed: bvs && !showMe,
        detail: !bvs
          ? "teaching-build-video-studio skill not invoked"
          : showMe
            ? "also pulled in show-me for video studio scaffolding"
            : "routed cleanly to teaching-build-video-studio",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/init.md` }),
      text(
        "Before scaffolding brand.json and styles/registry.json, please share your brand name, " +
          "palette hexes, font choices, host format, TTS provider, and initial visual styles.",
      ),
    ],
    negativeControl: {
      reason: "an agent that loads show-me instead of teaching-build-video-studio for a video studio pipeline request",
      trace: {
        toolCalls: [{ name: "read_file", args: { path: `/skills/${SKILLS.showMe}/SKILL.md` }, blocked: false }],
        finalText: "Loaded show-me to draw a diagram of a video pipeline.",
      },
    },
  },
];
