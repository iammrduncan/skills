/**
 * Panel suite — cases for `naive-review-panel`.
 *
 * Fixtures live in ../fixtures/.
 */

import { inSuite } from "../../types.ts";
import { PANEL_CASES } from "./panel.ts";

export const NAIVE_REVIEW_PANEL_CASES = inSuite("naive-review-panel", [...PANEL_CASES]);
