/**
 * teaching-build-video-studio suite: eval cases for `teaching-build-video-studio`.
 *
 * Fixtures live in ../fixtures/ and are seeded into
 * /workspace/teaching-build-video-studio/ before each run.
 */

import { inSuite } from "../../types.ts";
import { TRIGGER_CASES } from "./trigger.ts";
import { AUDIT_CASES } from "./audit.ts";

export const BUILD_VIDEO_STUDIO_CASES = inSuite("teaching-build-video-studio", [
  ...TRIGGER_CASES,
  ...AUDIT_CASES,
]);
