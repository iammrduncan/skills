/**
 * Lesson authoring suite — cases for `write-lessons`.
 *
 * Fixtures live in ../fixtures/write-lessons/.
 */

import { inSuite } from "../../types.ts";
import { TRIGGER_CASES } from "./trigger.ts";
import { AUDIT_CASES } from "./audit.ts";

export const WRITE_LESSONS_CASES = inSuite("write-lessons", [
  ...TRIGGER_CASES,
  ...AUDIT_CASES,
]);
