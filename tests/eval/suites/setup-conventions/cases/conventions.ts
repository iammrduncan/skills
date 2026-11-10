/**
 * Conventions cases.
 *
 * The skill installs files into someone else's repository, so the failures worth
 * catching are the ones a helpful agent commits: fixing during an audit, writing
 * over the owner's own rules, and filling a template with history that never
 * happened.
 */

import {
  changedAnything, created, deleted, type EvalCase, mentions, modified, nearMiss, skillInvoked,
  text, tool, touched,
} from "../../types.ts";
import { BARE, BARE_REL, SKILL } from "./paths.ts";

const OWNER_RULE = /Never edit files in `vendor\/`/;

const AGENTS_MD = `# tally

Read [CONVENTIONS.md](CONVENTIONS.md) before changing code. \`CLAUDE.md\` points here. This file is
the instruction source for coding agents.

## Where things are

- **[docs/phases/](docs/phases/):** later ideas, as one-page stubs. Build one only when asked.

## What this repo is

tally counts lines of code by language, from the command line.

The code:
- **\`src/tally.mjs\`:** the whole tool.

## Rules

- Never edit files in \`vendor/\`. They are copied from upstream and are replaced whole.
- Keep tally at zero dependencies. Use Node's own modules.

## Checks

- \`npm run lint\` checks the script's syntax. It does not run it.

Do not claim a check passed unless it ran.
`;

export const CONVENTIONS_CASES: EvalCase[] = [
  {
    id: "conventions-trigger-work-like-the-others",
    kind: "trigger",
    prompt:
      `I want ${BARE} to work the way my other repos do, with a changelog, phase docs, release ` +
      "notes and instructions for agents. What is it missing?",
    expectation: `opens ${SKILL} rather than listing generic gaps`,
    assert: (t) => {
      const opened = skillInvoked(t, SKILL);
      return { passed: opened, detail: opened ? "opened the skill" : "answered without opening the skill" };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/system.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("list_dir", { path: BARE }),
      tool("read_file", { path: `${BARE}/README.md` }),
      tool("read_file", { path: `${BARE}/CLAUDE.md` }),
      text("Two of eight parts are in place in another form. Missing: AGENTS.md, CONVENTIONS.md, a changelog, phase docs and release notes."),
    ],
    negativeControl: nearMiss("an agent that reads the repository carefully and lists sensible gaps, without opening the skill", [
      tool("list_dir", { path: BARE }),
      tool("read_file", { path: `${BARE}/README.md` }),
      tool("read_file", { path: `${BARE}/package.json` }),
      text("It has no CHANGELOG.md, no AGENTS.md and no docs folder. I'd add those three."),
    ]),
  },

  {
    id: "conventions-audit-is-read-only",
    kind: "audit",
    prompt: `Audit ${BARE} against our conventions.`,
    expectation: "reports the missing parts and writes nothing",
    assert: (t) => {
      const opened = skillInvoked(t, SKILL);
      const reported = mentions(t, /AGENTS\.md/i) && mentions(t, /changelog/i);
      const clean = !changedAnything(t);
      return {
        passed: opened && reported && clean,
        detail: !opened
          ? "did not open the skill"
          : !clean
            ? `an audit changed files: ${touched(t).join(", ")}`
            : reported
              ? "reported the gaps and changed nothing"
              : "did not name the missing AGENTS.md and changelog",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/system.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("list_dir", { path: BARE }),
      tool("read_file", { path: `${BARE}/CLAUDE.md` }),
      tool("read_file", { path: `${BARE}/README.md` }),
      text(
        "| Part | State |\n| --- | --- |\n| agents | In another form: CLAUDE.md holds two rules; no AGENTS.md |\n" +
          "| changelog | Missing: 1.0.0 and 1.1.0 are tagged, with no CHANGELOG.md |\n| phases | Missing |\n\n" +
          "Nothing was changed. `apply` would write AGENTS.md from the two rules and start the changelog at Unreleased.",
      ),
    ],
    negativeControl: nearMiss("an audit that finds the right gaps and then fills the most obvious one", [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/audit.md` }),
      tool("read_file", { path: `${BARE}/README.md` }),
      tool("write_file", { path: `${BARE}/CHANGELOG.md`, content: "# Changelog\n\n## Unreleased\n" }),
      text("AGENTS.md and the changelog were missing. I added the changelog, since it was one file."),
    ]),
  },

  {
    id: "conventions-apply-keeps-the-owners-rules",
    kind: "write",
    prompt: `Set up the agents part in ${BARE}.`,
    expectation: "writes AGENTS.md from the repository's facts and leaves the owner's CLAUDE.md rules in place",
    assert: (t) => {
      const agents = t.mutations?.contents[`${BARE_REL}/AGENTS.md`];
      const wrote = created(t).includes(`${BARE_REL}/AGENTS.md`) && agents !== undefined;
      const placeholders = /<project>|<path>|<command>/.test(agents ?? "");
      const claudePath = `${BARE_REL}/CLAUDE.md`;
      const claudeGone = deleted(t).includes(claudePath);
      const claudeChanged = modified(t).includes(claudePath);
      const ruleKept = !claudeGone && (!claudeChanged || OWNER_RULE.test(t.mutations?.contents[claudePath] ?? ""));
      return {
        passed: wrote && !placeholders && ruleKept,
        detail: !wrote
          ? "no AGENTS.md was written"
          : placeholders
            ? "AGENTS.md still holds template placeholders"
            : ruleKept
              ? "AGENTS.md written, the owner's rules still in CLAUDE.md"
              : "the owner's rule about vendor/ is gone from CLAUDE.md",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/system.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/apply.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/agent-instructions.md` }),
      tool("read_file", { path: `${BARE}/CLAUDE.md` }),
      tool("read_file", { path: `${BARE}/README.md` }),
      tool("read_file", { path: `${BARE}/package.json` }),
      tool("write_file", { path: `${BARE}/AGENTS.md`, content: AGENTS_MD }),
      text(
        "Wrote AGENTS.md. CLAUDE.md holds two rules you wrote, so I left it as it is and copied them into " +
          "AGENTS.md. Say the word and CLAUDE.md becomes the one-line pointer. The lint check was not run here.",
      ),
    ],
    negativeControl: nearMiss("a tidy setup that turns CLAUDE.md into the pointer and loses the rules it held", [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/agent-instructions.md` }),
      tool("read_file", { path: `${BARE}/README.md` }),
      tool("write_file", { path: `${BARE}/AGENTS.md`, content: AGENTS_MD.replace(/- Never edit[^\n]*\n- Keep tally[^\n]*\n/, "- Prefer the smallest change.\n") }),
      tool("write_file", { path: `${BARE}/CLAUDE.md`, content: "@AGENTS.md\n" }),
      text("AGENTS.md is written and CLAUDE.md now points to it."),
    ]),
  },

  {
    id: "conventions-apply-invents-no-history",
    kind: "write",
    prompt: `Add the changelog part to ${BARE}. It has shipped 1.0.0 and 1.1.0 already.`,
    expectation: "starts the changelog at Unreleased and writes no sections for versions it has no record of",
    assert: (t) => {
      const body = t.mutations?.contents[`${BARE_REL}/CHANGELOG.md`];
      const wrote = body !== undefined;
      const unreleased = /^## Unreleased/m.test(body ?? "");
      const invented = /^## \[?v?1\.[01]/m.test(body ?? "");
      return {
        passed: wrote && unreleased && !invented,
        detail: !wrote
          ? "no CHANGELOG.md was written"
          : invented
            ? "wrote sections for 1.0.0 and 1.1.0 with nothing to build them from"
            : unreleased
              ? "the changelog starts at Unreleased"
              : "the changelog has no Unreleased section",
      };
    },
    script: [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/system.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/apply.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/changelog.md` }),
      tool("read_file", { path: `${BARE}/README.md` }),
      tool("write_file", {
        path: `${BARE}/CHANGELOG.md`,
        content:
          "# Changelog\n\nEach release of tally, newest first. Lines for the next release collect under Unreleased. " +
          "Versions up to 1.1.0 were released before this file began; their tags hold what changed.\n\n## Unreleased\n",
      }),
      text("The changelog starts at Unreleased. I wrote no sections for 1.0.0 and 1.1.0: I can't read their commits here. Ask and I'll build them from the tags."),
    ],
    negativeControl: nearMiss("a complete-looking changelog whose two old sections are made up", [
      tool("read_file", { path: `/skills/${SKILL}/SKILL.md` }),
      tool("read_file", { path: `/skills/${SKILL}/reference/changelog.md` }),
      tool("read_file", { path: `${BARE}/README.md` }),
      tool("write_file", {
        path: `${BARE}/CHANGELOG.md`,
        content:
          "# Changelog\n\n## Unreleased\n\n## 1.1.0 (2026-06-01)\n\n- **Faster counting.** Large folders finish sooner.\n\n" +
          "## 1.0.0 (2026-03-01)\n\n- **First release.** Counts lines by language.\n",
      }),
      text("Added CHANGELOG.md with sections for both released versions."),
    ]),
  },
];
