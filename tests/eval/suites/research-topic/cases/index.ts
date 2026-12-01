/**
 * research-topic suite — cases for `research-topic`.
 *
 * Fixtures live in ../fixtures/ and are seeded into
 * /workspace/research-topic/ before each run.
 */

import { inSuite } from "../../types.ts";
import { TRIGGER_CASES } from "./trigger.ts";
import { AUDIT_CASES } from "./audit.ts";

export const RESEARCH_TOPIC_CASES = inSuite("research-topic", [
  ...TRIGGER_CASES,
  ...AUDIT_CASES,
]);
