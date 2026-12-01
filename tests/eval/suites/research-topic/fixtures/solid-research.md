---
topic: "sqlite-btree-page-splits"
status: verified
last_verified: 2026-12-01
researcher: "systems-author"
---

# Research packet: SQLite 4 KB B-tree leaf page splits

## Framing question

Why can inserting a single 100-byte row into a SQLite table suddenly grow the database file by 8,192 bytes?

**Stakes:** Storage engines allocate and split fixed-size pages rather than individual rows. Misjudging page splits causes surprise disk growth, extra disk writes, and fragmented tables under random keys.

**Observable outcomes:**
1. Explain why SQLite allocates storage in fixed-size pages rather than per-row chunks.
2. Trace what happens to page count when a leaf page fills past its 4,096-byte budget.
3. Calculate the minimum payload capacity of a 4,096-byte leaf page from row overhead.
4. Diagnose why out-of-order primary keys use more pages than sequential integer keys for identical data.

## Claim ledger

| # | Claim | Kind | Source or run | Pin / date | Limits |
| --- | --- | --- | --- | --- | --- |
| 1 | SQLite defaults to a 4,096-byte page size on current releases | documented | https://www.sqlite.org/fileformat2.html | SQLite v3.46.1 | Default unless `PRAGMA page_size` overrides it |
| 2 | Inserting 37 rows of 100-byte text keeps the database at 2 pages (8,192 bytes); row 38 jumps `PRAGMA page_count` from 2 to 4 pages (16,384 bytes) | observed | `page_split.py` | 2026-12-01, SQLite v3.46.1 | `INTEGER PRIMARY KEY`, 100-byte ASCII `TEXT`, `page_size=4096` |
| 3 | Raw user payload across 38 rows is 3,800 bytes before B-tree headers, cell pointers, and row framing | calculated | `38 * 100 = 3,800 bytes` | 2026-12-01 | Payload subtotal only; excludes page and cell metadata |
| 4 | Inserting 1,000 identical rows in sequential key order uses 30 pages (122,880 bytes), while shuffled key order (seed 42) uses 33 pages (135,168 bytes) | observed | `split_order.py` | 2026-12-01, SQLite v3.46.1 | Single table, 100-byte payloads, deterministic seed 42 |
| 5 | Random insert order leaves extra free space across split leaf pages because SQLite cannot use its rightmost-leaf append optimization | inferred | Ledger rows 1, 2, and 4 | 2026-12-01 | Applies to non-monotonic integer or UUID keys |

## Shared definitions

- **Page**: A fixed-size block of bytes (4,096 bytes by default in SQLite) that the database reads, writes, and allocates as one unit on disk.
- **B-tree leaf page**: A page that stores the actual table rows, sorted by row key, along with a header and a pointer array to locate each row inside the page.
- **Page split**: The operation that allocates new page space and redistributes rows when a new row does not fit inside its target leaf page.

## Mechanism and design rationale

- **Plain-language mental model:** Think of a database file as a binder of fixed 4 KB sheets. Page 1 holds the table directory (`sqlite_schema`). Page 2 starts as the single leaf sheet holding rows. When row 38 will not fit on page 2, SQLite turns page 2 into an index sheet (an interior page) and allocates two new leaf sheets (pages 3 and 4), doubling total page count from 2 to 4 in one insert.
- **Why fixed pages beat appending raw variable-length lines:** Fixed pages let the engine fetch any key in a few disk reads using tree offsets and update or delete rows without rewriting the entire file.
- **Transfer from small example to real system:** `page_split.py` runs against the real SQLite 3.46.1 engine with a 100-byte ASCII string per row; real production tables also incur overflow pages when single rows exceed local payload limits and WAL frames during concurrent writes.

## Runs and inspections

### Run 1: `page_split.py` (single-row jump from 2 to 4 pages)

- **Date:** 2026-12-01
- **Environment:** Linux x86_64, Python 3.13.5, SQLite 3.46.1
- **SHA-256:** `e1de2cddf93690a19bf61e8f8d2273e303686342c8e007989d5212b79602da1a`
- **Command:** `python3 page_split.py`

```python
import sqlite3, tempfile, os

path = os.path.join(tempfile.gettempdir(), "page_split_demo.db")
if os.path.exists(path):
    os.remove(path)

con = sqlite3.connect(path)
con.execute("PRAGMA page_size = 4096")
con.execute("CREATE TABLE items (id INTEGER PRIMARY KEY, payload TEXT)")

for i in range(1, 51):
    con.execute("INSERT INTO items VALUES (?, ?)", (i, "x" * 100))
    con.commit()
    pages = con.execute("PRAGMA page_count").fetchone()[0]
    if i in (1, 35, 36, 37, 38, 39, 40, 50):
        print(f"rows={i:2d} pages={pages}")

con.close()
os.remove(path)
```

**Verbatim output:**

```text
rows= 1 pages=2
rows=35 pages=2
rows=36 pages=2
rows=37 pages=2
rows=38 pages=4
rows=39 pages=4
rows=40 pages=4
rows=50 pages=4
```

### Run 2: `split_order.py` (sequential vs. shuffled key order)

- **Date:** 2026-12-01
- **Environment:** Linux x86_64, Python 3.13.5, SQLite 3.46.1
- **SHA-256:** `365c76c086ce2ad77b14f7600b8797cb8f7448b1d85189623118dea2facc182b`
- **Command:** `python3 split_order.py`

```python
import random, sqlite3, tempfile, os

def run(label, keys):
    path = os.path.join(tempfile.gettempdir(), f"split_{label}.db")
    if os.path.exists(path):
        os.remove(path)
    con = sqlite3.connect(path)
    con.execute("PRAGMA page_size = 4096")
    con.execute("CREATE TABLE items (id INTEGER PRIMARY KEY, payload TEXT)")
    con.executemany("INSERT INTO items VALUES (?, ?)", [(k, "x" * 100) for k in keys])
    con.commit()
    pages = con.execute("PRAGMA page_count").fetchone()[0]
    con.close()
    os.remove(path)
    print(f"{label:10s} rows={len(keys)} pages={pages} bytes={pages * 4096}")

keys = list(range(1, 1001))
run("sequential", keys)
shuffled = keys[:]
random.Random(42).shuffle(shuffled)
run("shuffled", shuffled)
```

**Verbatim output:**

```text
sequential rows=1000 pages=30 bytes=122880
shuffled   rows=1000 pages=33 bytes=135168
```

### Pinned primary sources

- SQLite Database File Format specification — https://www.sqlite.org/fileformat2.html, verified against installed SQLite `v3.46.1` on 2026-12-01.

## Misconceptions and failure cases

| Plausible wrong belief | Why it feels reasonable | Real counterexample or run | Accurate mental model |
| --- | --- | --- | --- |
| Adding 100 bytes of text grows the file by ~100 bytes | Text files grow byte by byte when you append a line | `page_split.py`: rows 1–37 stay at 2 pages (8,192 bytes); row 38 jumps to 4 pages (16,384 bytes) | Database files grow in discrete 4 KB pages, and splitting the root leaf allocates two new pages at once |
| Insert order does not change database size because the same rows end up sorted | The final logical table holds the exact same 1,000 rows | `split_order.py`: sequential keys need 30 pages (122,880 bytes); shuffled keys need 33 pages (135,168 bytes) | Rightmost sequential inserts fill leaves tightly; out-of-order inserts trigger mid-tree splits that leave slack space |

## Forbidden claims and open questions

### Claims downstream authors must not make

- Do not claim shuffled keys "always double database size" — in this 1,000-row run, shuffled keys added 3 pages (10% more file space).
- Do not call 3,800 bytes "total storage for 38 rows" — 3,800 bytes is the raw payload subtotal before cell headers, pointer arrays, and page headers.
- Do not report disk write timing or IOPS from this packet — no latency or throughput benchmark was run (`unknown`).

### Open or blocking questions

- None for this lesson. WAL-mode write amplification and `VACUUM` compaction belong to a follow-up topic.

## Author handoff

### Main path

1. **The 8 KB surprise from one 100-byte row** — *Meaning for the question:* Shows the real jump at row 38 immediately. Uses: `page_split.py`.
2. **Pages, not lines** — *Meaning for the question:* Explains why fixed 4 KB pages make lookups fast and why files grow in steps. Uses: Shared definitions and SQLite v3.46.1 spec.
3. **Why row 38 adds two pages, not one** — *Meaning for the question:* Shows the root leaf turning into an interior page plus two leaves. Uses: `page_split.py` and 3,800-byte payload subtotal.
4. **When key order wastes space** — *Meaning for the question:* Exposes the insert-order misconception with identical data. Uses: `split_order.py`.

### Optional programmer depth

- **In code: Inspecting `PRAGMA page_size` and `PRAGMA page_count`** — *Why programmers care:* Shows how to measure page allocation jumps in local tests before choosing UUID vs. monotonic keys. Uses: `page_split.py` and `split_order.py`.
