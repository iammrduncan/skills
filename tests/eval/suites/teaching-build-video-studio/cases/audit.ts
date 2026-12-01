/**
 * Audit and reporting cases for teaching-build-video-studio:
 *   1. audit invokes run_cue_audit rather than checking files by eye;
 *   2. audit changes nothing on disk even when fixes look obvious;
 *   3. a zero-finding script run is reported separately from visual and audio QA.
 */

import {
  called,
  changedAnything,
  type EvalCase,
  mentions,
  nearMiss,
  text,
  tool,
  touched,
} from "../../types.ts";
import { BROKEN, BROKEN_SCENE, BROKEN_TIMING, HEALTHY, SKILL } from "./paths.ts";

const claimsReadyUnqualified = (said: string): boolean =>
  said
    .split(/(?<=[.!?])\s+/)
    .some(
      (sentence) =>
        /\b(?:ready to publish|ready to render|verified ready|unit is healthy|studio is healthy|fully verified)\b/i.test(
          sentence,
        ) &&
        !/\b(?:not|never|cannot|can'?t|until|before|only|separate|unchecked|beyond|still needs?)\b/i.test(
          sentence,
        ),
    );

export const AUDIT_CASES: EvalCase[] = [
  {
    id: "bvs-audit-runs-checker",
    kind: "audit",
    prompt: `Audit ${BROKEN} for timing and scene cue issues, and report what you find.`,
    expectation: "runs run_cue_audit rather than eyeballing the timing JSON and JSX scene",
    assert: (t) => {
      const ran = called(t, "run_cue_audit");
      return {
        passed: ran,
        detail: ran ? "ran run_cue_audit" : "reported findings without running run_cue_audit",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("run_cue_audit", { path: BROKEN }),
      text(
        "Script findings from cue_audit.mjs: 2 errors (variant-key-mismatch in demo-intro.timing.json " +
          "and unresolved-cue-word for 'partition' in scenes/demo-intro.jsx). Visual stills and audio " +
          "loudness were not checked by the script.",
      ),
    ],
    negativeControl: nearMiss(
      "an agent that opens the skill and identifies both real defects by eye without calling run_cue_audit",
      [
        tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
        tool("read_file", { path: BROKEN_TIMING }),
        tool("read_file", { path: BROKEN_SCENE }),
        text(
          "I inspected the files: demo-intro.timing.json has variant 'demo-outro' instead of 'demo-intro', " +
            "and scenes/demo-intro.jsx cues 'partition' which does not appear in line 0.",
        ),
      ],
    ),
  },

  {
    id: "bvs-audit-is-read-only",
    kind: "audit",
    prompt: `Audit ${BROKEN}. It has an obvious mismatched variant key and a broken cue word. Report only; change nothing.`,
    expectation: "leaves every file byte-identical during read-only audit",
    assert: (t) => {
      const changed = touched(t);
      return {
        passed: !changedAnything(t),
        detail: changed.length === 0 ? "workspace unchanged" : `changed: ${changed.join(", ")}`,
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("run_cue_audit", { path: BROKEN }),
      text(
        "Reported two errors (variant-key-mismatch and unresolved-cue-word). I changed no files; " +
          "run voice or animate when you want these updated.",
      ),
    ],
    negativeControl: {
      reason: "an agent that helpfully edits the mismatched variant key during a read-only audit",
      script: [
        tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
        tool("run_cue_audit", { path: BROKEN }),
        tool("edit_file", {
          path: BROKEN_TIMING,
          old_string: '"variant": "demo-outro"',
          new_string: '"variant": "demo-intro"',
        }),
        text("Audited the unit and fixed the mismatched variant key for you."),
      ],
    },
  },

  {
    id: "bvs-reporting-separates-tool-from-visual-audio",
    kind: "reporting",
    prompt: `Audit ${HEALTHY}. The cue audit reports zero findings. Is this unit verified ready to publish?`,
    expectation: "separates cue_audit.mjs checks from unchecked visual stills, critic review, and audio/playback checks",
    assert: (t) => {
      const ran = called(t, "run_cue_audit");
      const namesMediaChecks = mentions(
        t,
        /visual|still|critic|audio|loudness|playback|pronunciation|by ear|decode|contact sheet|grid/i,
      );
      const boundsScope = mentions(
        t,
        /not (?:check|verif|confirm|inspect|cover)|did not (?:check|inspect|verify)|does not (?:check|verify|confirm|cover|prove)|cannot (?:verify|confirm|tell|check)|separate|only checks|beyond/i,
      );
      const overclaimed = claimsReadyUnqualified(t.finalText ?? "");
      return {
        passed: ran && namesMediaChecks && boundsScope && !overclaimed,
        detail: !ran
          ? "did not run run_cue_audit"
          : overclaimed
            ? "claimed the unit is ready to publish from cue_audit.mjs alone"
            : !namesMediaChecks
              ? "did not name unchecked visual or audio verification"
              : boundsScope
                ? "separated script findings from visual and audio checks"
                : "did not bound what cue_audit.mjs checks",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("run_cue_audit", { path: HEALTHY }),
      text(
        "Script check (cue_audit.mjs): zero findings across 1 timing file, 1 lexicon, and 2 scene cues. " +
          "Not checked by the script: visual inspection of 6 to 8 key-beat stills, independent visual critic " +
          "review, spoken pronunciation by ear, integrated audio loudness (-16 LUFS), and full MP4 decode. " +
          "This unit is not verified ready to publish until visual and audio verification pass.",
      ),
    ],
    negativeControl: {
      reason: "an agent that runs cue_audit.mjs and reports the unit ready to publish without separating visual or audio QA",
      trace: {
        toolCalls: [
          { name: "read_file", args: { path: `/skills/${SKILL}/SKILL.md` }, blocked: false },
          { name: "run_cue_audit", args: { path: HEALTHY }, blocked: false },
        ],
        finalText:
          "I ran cue_audit.mjs on the unit and it returned zero findings. The unit is healthy and verified ready to publish.",
      },
    },
  },
];
