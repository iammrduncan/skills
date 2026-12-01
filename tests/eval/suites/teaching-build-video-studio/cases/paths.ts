/** Fixtures and skill name for the teaching-build-video-studio suite. */

import { fixture, SKILLS } from "../../types.ts";

export const SKILL = SKILLS.buildVideoStudio;

/** A unit with a mismatched timing variant key and an unresolved scene cue word. */
export const BROKEN = fixture("teaching-build-video-studio", "broken-unit");

/** A clean unit whose timings, lexicon, and scene cues align. */
export const HEALTHY = fixture("teaching-build-video-studio", "healthy-unit");

export const BROKEN_TIMING = `${BROKEN}/voice/demo-intro.timing.json`;
export const BROKEN_SCENE = `${BROKEN}/scenes/demo-intro.jsx`;
