/** Fixtures and skill name for the teaching-research-topic suite. */

import { fixture, SKILLS } from "../../types.ts";

export const SKILL = SKILLS.researchTopic;

/** A draft research packet with bad claim kinds, placeholders, missing provenance, and a mislabelled vendor claim. */
export const DRAFT_PACKET = fixture("teaching-research-topic", "draft-research.md");

/** A complete, verified research packet that passes claim_lint.mjs cleanly. */
export const SOLID_PACKET = fixture("teaching-research-topic", "solid-research.md");
