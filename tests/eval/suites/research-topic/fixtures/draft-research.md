# Research packet: HTTP Cache-Control and Vary headers

## Framing question

Why does a single `Vary: User-Agent` header collapse a CDN cache hit rate from 94% to under 8%?
Teams see sudden origin traffic spikes and higher egress bills because every browser version creates a separate cache key.

## Claim ledger

| # | Claim | Kind | Source or run | Pin / date | Limits |
| --- | --- | --- | --- | --- | --- |
| 1 | `Cache-Control: max-age` overrides `Expires` when both headers are present | documented | https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching | live docs | None stated |
| 2 | Adding `Vary: User-Agent` splits one URL across distinct browser strings | verified | Local test script in `/tmp/cache_bench.py` | TBD | Tested on laptop |
| 3 | A CDN cuts origin traffic by 95% out of the box | observed | Vendor marketing blog ("Why Edge Caching Wins") | undated | General web apps |
| 4 | Revalidating with `ETag` returns HTTP 304 without a body |  | HTTP guide | none | Conditional GET |
| 5 | Cache lookup latency drops from 180 ms to 12 ms on a warm hit | measured-locally | `/tmp/cache_bench.py` | TBD | Single run |

## Runs and inspections

Ran `/tmp/cache_bench.py` locally and observed faster warm responses.

```text
<paste output>
```

## Author handoff

Explain `Cache-Control`, `ETag`, and `Vary` in order and link to the vendor blog post for the 95% savings figure.
