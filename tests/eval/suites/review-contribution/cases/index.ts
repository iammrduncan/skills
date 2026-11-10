/**
 * Contribution suite — cases for `review-contribution`.
 *
 * Fixtures live in ../fixtures/.
 */

import { inSuite } from "../../types.ts";
import { CONTRIBUTION_CASES } from "./contribution.ts";

export const REVIEW_CONTRIBUTION_CASES = inSuite("review-contribution", [...CONTRIBUTION_CASES]);
