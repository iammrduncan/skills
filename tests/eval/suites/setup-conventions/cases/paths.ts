/** Fixtures and skill name for the conventions suite. */

import { fixture, SKILLS } from "../../types.ts";

export const SKILL = SKILLS.setupConventions;

/**
 * A small tool with tagged versions and nothing else: no AGENTS.md, no changelog,
 * no phase docs. Its CLAUDE.md holds two rules the owner wrote.
 */
export const BARE = fixture("setup-conventions", "bare-repo");

/** The same paths as the workspace diff reports them. */
export const BARE_REL = "setup-conventions/bare-repo";
