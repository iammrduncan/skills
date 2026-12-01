/**
 * Lesson authoring suite — cases for `teaching-write-lessons`.
 *
 * Fixtures live in ../fixtures/teaching-write-lessons/.
 */

import { inSuite } from "../../types.ts";
import { TRIGGER_CASES } from "./trigger.ts";
import { AUDIT_CASES } from "./audit.ts";

export const WRITE_LESSONS_CASES = inSuite("teaching-write-lessons", [
  ...TRIGGER_CASES,
  ...AUDIT_CASES,
]);
