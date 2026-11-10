/**
 * Conventions suite — cases for `setup-conventions`.
 *
 * Fixtures live in ../fixtures/.
 */

import { inSuite } from "../../types.ts";
import { CONVENTIONS_CASES } from "./conventions.ts";

export const SETUP_CONVENTIONS_CASES = inSuite("setup-conventions", [...CONVENTIONS_CASES]);
