/** Fixtures and skill name for the lesson-authoring suite. */

import { fixture, SKILLS } from "../../types.ts";

export const SKILL = SKILLS.writeLessons;

/** A flawed two-host script with positional slugs, code read aloud, and a straight-man partner. */
export const BLOATED = fixture("teaching-write-lessons", "bloated-script.md");

/** An intact HTTP cache lesson script that passes every deterministic check. */
export const CLEAN = fixture("teaching-write-lessons", "clean-script.md");
