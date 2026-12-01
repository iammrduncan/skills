# Claim ledger taxonomy and honesty rules

**Writes files?** No. Reference standard used by `audit`, `plan`, and `build`.

Every consequential claim in a research packet gets one row in the Claim Ledger and one exact kind from the nine categories below. Never invent new labels (`verified`, `confirmed`, `fact`, or unscoped `measured`).

## The nine claim kinds

| Kind | Meaning | Required evidence in packet | Honest inline phrasing (for downstream authors) |
| --- | --- | --- | --- |
| `stored` | Read directly from a pinned file, binary header, config, or local artifact without executing it | File path or URL plus commit SHA, version tag, release date, or SHA-256 hash | "The SQLite file header stores 4,096 bytes per page." |
| `executed` | Produced by running a small self-contained script you wrote to show a rule or small example | Full script (<30 lines), SHA-256, exact command, verbatim output, date, and stack | "Running this 14-line script produces two distinct cache keys." |
| `observed` | Produced by running the real target engine, protocol, library, or runtime on concrete inputs | Full script or command, pinned target version/hash, verbatim output, date, and stack | "In this run against SQLite 3.46, inserting row 38 jumped the database from 2 pages to 4." |
| `measured-locally` | Timed, profiled, or resource-measured on a specific local machine | Full benchmark command, verbatim output, date, and machine/OS/runtime stack | "On this Linux x86_64 laptop, zlib level 6 compressed the 1 MB JSON file in 38 ms." |
| `calculated` | Derived mathematically from pinned constants, formulas, or verified counts without running the target | Exact formula, input sources, arithmetic result, and stated assumptions | "We calculated at least 640 KB for 10,000 64-byte entries, excluding allocator overhead." |
| `documented` | Stated by a primary specification, RFC, official manual, or installed source code | Spec number, version tag, commit SHA, or installed source path + line numbers + SHA-256 | "RFC 9111 section 4.2.2 requires caches to honor `max-age` over `Expires`." |
| `publisher-reported` | Claimed by a vendor, maintainer, blog post, README, or datasheet without local verification | Pinned URL plus release version or publication date | "The maintainer reports a 3x throughput gain in the v2.4 release notes." |
| `inferred` | Reasoned conclusion linking two or more verified rows, not directly measured or quoted | Explicit citation to supporting ledger row numbers and the inference boundary | "Because each payload exceeds 2 KB, at most one payload fits in a 4 KB leaf page." |
| `unknown` | Unverified, blocked on access or hardware, or contradictory across sources | What is missing and what run or source would settle it | "We have not measured peak memory on ARM64 hardware." |

## Inline honesty rules

1. **Put honesty inside the sentence.** Downstream lessons and articles carry scope in plain words where the claim appears (*"on these four requests"*, *"we calculated"*, *"the vendor reports"*).
2. **Never dump caveat paragraphs.** Do not tell downstream authors to open or close with defensive disclaimers (*"nothing here was tested in production"*). Keep hashes, commands, and audit boundaries in the research packet.
3. **Name units explicitly.** Never force a reader to guess bits vs. bytes, decimal KB vs. binary KiB, compressed vs. wire size, or configured maximum vs. observed usage.
4. **Separate partial totals from full totals.** If a calculation covers only payload bytes and omits headers or metadata, call it a subtotal in the same sentence.

## Common overclaim traps

| Tempting overclaim | Why it fails | Honest correction |
| --- | --- | --- |
| Tagging a vendor benchmark as `observed` or `measured-locally` | You read a blog post; you did not run the workload | Tag it `publisher-reported` and cite the release note or publication date |
| Calling `count * struct_size` "peak memory usage" | Excludes allocator overhead, indexes, buffers, and stack frames | Tag it `calculated`, name the assumptions, and call it a lower bound or subtotal |
| Generalizing a small test ("DNS resolvers always honor TTL") | Edge cases (stale-while-revalidate, negative caching, clamped minimums) break absolutes | Scope to the tested cases, record the exception, and write wording that survives it |
| Citing a floating `main` branch URL for `documented` behavior | The file can change next week and invalidate line numbers | Pin the commit SHA, release tag, spec number, or local file SHA-256 |
| Tagging an unrun code snippet as `executed` | Unrun code routinely hides syntax errors, wrong counts, or edge-case mismatches | Execute it and record verbatim output, or mark the claim `unknown` |
| Referring to a scratch path (`/tmp/demo.py`) as evidence | Scratch directories disappear after the session | Embed the full script, hash, command, and output directly in the packet |
