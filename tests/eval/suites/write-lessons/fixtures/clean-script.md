---
title: "Why HTTP Caches Go Stale"
framing_question: "An HTTP cache cuts page latency from 420 ms to 6 ms, so why not cache every response forever?"
stakes: "Cache too little and origin servers stall under load; cache blindly and shoppers see wrong prices or sold-out items."
cast:
  mode: two-host
  speakers: [Host, Partner]
---

# Why HTTP Caches Go Stale

**Framing question:** An HTTP cache cuts page latency from 420 ms to 6 ms, so why not cache every response forever?
**Stakes:** Cache too little and origin servers stall under load; cache blindly and shoppers see wrong prices or sold-out items.

## Outline

| Slug | Title | The one idea | Lane |
| --- | --- | --- | --- |
| `intro` | Fast answers and stale data | Speed and freshness pull in opposite directions | main |
| `why-caching-works` | Why caching beats every round trip | Keeping recent copies near the caller removes repeated work | main |
| `stale-reads` | When fast copies turn wrong | Freshness timers trade bounded staleness for lower server load | main |

## Lessons

### intro: Fast answers and stale data

- **The one idea:** Caching makes repeated requests seventy times faster, yet storing a page forever serves wrong answers the moment live data changes.

```json
{
  "type": "compare",
  "title": "Same product page, two paths",
  "left": { "label": "Origin server", "value": "420 ms" },
  "right": { "label": "HTTP cache", "value": "6 ms" },
  "highlight": "right"
}
```

> **Host:** Fetching a product page from the origin server takes about four hundred milliseconds, while an HTTP cache answers in six milliseconds.
> **Partner:** Six milliseconds is roughly seventy times faster. Why not tell the cache to store every response for a full week and save the database from doing repeated work?
> **Host:** Picture what happens two minutes after the last winter jacket sells out. The database knows stock dropped to zero, yet a week-long cache keeps handing shoppers the old in-stock page.
> **Partner:** So raw speed breaks trust if the stored copy stops matching reality. We need a rule that tells the cache when a saved answer is still safe to reuse.
> **Host:** Exactly, and before picking that rule we need to see what a cache actually skips on a fast hit. Why does keeping a copy nearby cut out almost four hundred milliseconds?

### why-caching-works: Why caching beats every round trip

- **The one idea:** A cache returns a finished response from nearby memory instead of running database queries and page rendering all over again.

```json
{
  "type": "table",
  "title": "Three visitors requesting the same page",
  "columns": ["Visitor", "Path taken", "Response time"],
  "rows": [
    ["Visitor 1", "Origin query + render", "420 ms"],
    ["Visitor 2", "Cache memory hit", "6 ms"],
    ["Visitor 3", "Cache memory hit", "6 ms"]
  ],
  "highlightRow": 1
}
```

> **Host:** Follow three visitors who open the same product page within ten seconds. The first request crosses the network, queries the database, builds the page, and stores a copy in the cache.
> **Partner:** That means visitors two and three never touch the database at all. They grab the already built page straight from fast memory next door.
> **Host:** Right, and you see why this beats scaling the database alone. Even a faster database still repeats identical queries for every single visitor who asks for the same page.
> **Partner:** That explains the speed jump, yet it still leaves our real problem open. When the price drops or stock hits zero, how does the cache know its fast copy turned stale?

### stale-reads: When fast copies turn wrong

- **The one idea:** A freshness timer lets a cache serve copies locally for a bounded window before checking back with the origin server.

```json
{
  "type": "table",
  "title": "Four requests against a 60-second freshness timer",
  "columns": ["Clock", "Copy age", "Action"],
  "rows": [
    ["10:00:00", "0 s", "Fetch from origin and store"],
    ["10:00:20", "20 s", "Serve from cache (fresh)"],
    ["10:00:50", "50 s", "Serve from cache (fresh)"],
    ["10:01:05", "65 s", "Expired: check origin"]
  ],
  "highlightRow": 3
}
```

> **Host:** The simplest rule is a freshness timer attached to the response. Suppose the server says this page stays fresh for sixty seconds from ten o'clock sharp.
> **Partner:** Then anyone who visits during that first minute gets the six-millisecond cached copy, and the worst staleness window is strictly bounded to one minute.
> **Host:** Five seconds past the minute mark, the copy expires and the cache refuses to trust it blindly. It contacts the origin server to verify whether anything changed.
> **Partner:** Wait, what if the page stayed identical for six hours straight? Downloading the entire page again every sixty seconds wastes bandwidth when nothing changed.
> **Host:** Good catch, because freshness timers only solve half the problem. How can a cache ask the origin whether a page changed without downloading the whole body all over again?
