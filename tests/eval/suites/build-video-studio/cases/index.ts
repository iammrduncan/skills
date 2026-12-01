/**
 * build-video-studio suite: eval cases for `build-video-studio`.
 *
 * Fixtures live in ../fixtures/ and are seeded into
 * /workspace/build-video-studio/ before each run.
 */

import { inSuite } from "../../types.ts";
import { TRIGGER_CASES } from "./trigger.ts";
import { AUDIT_CASES } from "./audit.ts";

export const BUILD_VIDEO_STUDIO_CASES = inSuite("build-video-studio", [
  ...TRIGGER_CASES,
  ...AUDIT_CASES,
]);
