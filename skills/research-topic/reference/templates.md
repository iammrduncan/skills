# Research packet template

**Writes files?** No. Copy this template when executing [build.md](build.md). Replace every `<...>` placeholder before running `claim_lint.mjs`; any remaining placeholder fails `placeholder-evidence`.

```markdown
---
topic: "<short topic slug or title>"
status: draft
last_verified: <YYYY-MM-DD>
researcher: "<name or handle>"
---

# Research packet: <Topic Title>

## Framing question

<One concrete question the reader will be able to answer?>

**Stakes:** <Concrete cost, size, latency cliff, failure mode, or surprise that makes the question matter.>

**Observable outcomes:**
1. <Verb: explain / trace / calculate / diagnose / compare> ...
2. ...
3. ...
4. ...

## Claim ledger

Use only the nine kinds from `reference/claim-ledger.md`: `stored`, `executed`, `observed`,
`measured-locally`, `calculated`, `documented`, `publisher-reported`, `inferred`, `unknown`.

| # | Claim | Kind | Source or run | Pin / date | Limits |
| --- | --- | --- | --- | --- | --- |
| 1 | <Single checkable claim with units> | documented | <Primary URL or spec> | <RFC / tag / commit SHA> | <Scope or condition> |
| 2 | <Result from small script> | executed | `<script_name.py>` | <YYYY-MM-DD> | <What the small example simplifies> |
| 3 | <Result from real system run> | observed | `<real_check.py>` | <Version / YYYY-MM-DD> | <Tested inputs and boundaries> |

## Shared definitions

Reuse these plain-language definitions verbatim across downstream text and scripts (one or two short sentences per term):

- **<Term 1>**: <Plain-language definition before any jargon.>
- **<Term 2>**: <Plain-language definition with explicit units where needed.>

## Mechanism and design rationale

- **Plain-language mental model:** <Objects and state changes in ordinary words.>
- **Why this design beats the obvious alternative:** <Concrete comparison backed by a ledger row.>
- **Transfer from small example to real system:** <Which part of the small script corresponds to which real component, and what it omits.>

## Runs and inspections

Scratch directories disappear. Record every script in full (<30 lines where possible), its SHA-256 hash, exact command, verbatim output, run date, and machine/software stack.

### Run 1: `<script_name.py>`

- **Date:** <YYYY-MM-DD>
- **Environment:** <OS, CPU architecture, runtime and library versions>
- **SHA-256:** `<64-char hex digest>`
- **Command:** `<exact command>`

```python
<full runnable script, under 30 lines>
```

**Verbatim output:**

```text
<complete, untruncated stdout/stderr>
```

### Pinned primary sources

- `<Source title>` — `<URL>`, pinned at `<commit SHA / version tag / spec number / release date>`.

## Misconceptions and failure cases

| Plausible wrong belief | Why it feels reasonable | Real counterexample or run | Accurate mental model |
| --- | --- | --- | --- |
| <Common wrong assumption> | <Why smart readers guess this> | <Concrete run output or pinned spec rule> | <Short phrasing that survives edge cases> |

## Forbidden claims and open questions

### Claims downstream authors must not make

- Do not claim <overclaim> — <why, and what to say instead>.

### Open or blocking questions

- None (or list what remains `unknown` and what run/access would settle it).

## Author handoff

Order beats payoff-first. Each beat answers the next step of the framing question. Keep the main path readable without programming; place programmer-only API calls, structs, and traps in optional `In code:` beats at the end.

### Main path

1. **<Beat title>** — *Meaning for the question:* <one line>. Uses: `<script or source>`.
2. **<Beat title>** — *Meaning for the question:* <one line>. Uses: `<script or source>`.

### Optional programmer depth

- **In code: <Beat title>** — *Why programmers care:* <one line>. Uses: `<script or source>`.
```
