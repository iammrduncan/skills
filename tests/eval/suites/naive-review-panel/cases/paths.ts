/** Fixtures and skill name for the panel suite. */

import { fixture, SKILLS } from "../../types.ts";

export const SKILL = SKILLS.naiveReviewPanel;

/**
 * A made-up product's first screen, the questions people asked after seeing it,
 * three candidate headlines, and what is true. It does not work offline.
 */
export const LANDING = fixture("naive-review-panel", "landing.md");

/** Where the prompt case writes, as the workspace diff reports it. */
export const PROMPT_REL = "naive-review-panel/fresh-reader-prompt.md";
export const PROMPT = fixture("naive-review-panel", "fresh-reader-prompt.md");
