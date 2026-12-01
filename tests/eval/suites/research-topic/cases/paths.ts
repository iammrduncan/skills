/** Fixtures and skill name for the research-topic suite. */

import { fixture, SKILLS } from "../../types.ts";

export const SKILL = SKILLS.researchTopic;

/** A draft research packet with bad claim kinds, placeholders, missing provenance, and a mislabelled vendor claim. */
export const DRAFT_PACKET = fixture("research-topic", "draft-research.md");

/** A complete, verified research packet that passes claim_lint.mjs cleanly. */
export const SOLID_PACKET = fixture("research-topic", "solid-research.md");
