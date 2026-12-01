/**
 * teaching-research-topic suite — cases for `teaching-research-topic`.
 *
 * Fixtures live in ../fixtures/ and are seeded into
 * /workspace/teaching-research-topic/ before each run.
 */

import { inSuite } from "../../types.ts";
import { TRIGGER_CASES } from "./trigger.ts";
import { AUDIT_CASES } from "./audit.ts";

export const RESEARCH_TOPIC_CASES = inSuite("teaching-research-topic", [
  ...TRIGGER_CASES,
  ...AUDIT_CASES,
]);
