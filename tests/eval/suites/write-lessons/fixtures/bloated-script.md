# B-Tree Indexes

## Lessons

### m1: B-tree node layout

```json
{ "type": "diagram", "title": "Page layout", "nodes": ["header", "keys", "pointers"] }
```

> **Host:** Every database page on disk starts with a fixed metadata region called page_header_size followed by sorted keys and child offsets arranged as a tuple (4, 16, 4096) that controls fanout across internal nodes.
> **Partner:** Got it.
> **Host:** When the engine executes read_node() to inspect slot_array[0], it scans key ranges in memory until it locates the child pointer for the next level down in the tree hierarchy.
> **Partner:** Why is that?
> **Host:** Because each page matches one operating-system disk block, every hop down the tree loads hundreds of keys in a single read rather than chasing scattered records across spinning platters or solid-state flash pages.
> **Partner:** Makes sense.

### m2: Search path and splits

```json
{ "type": "table", "title": "Split cost", "columns": ["Metric", "Value"], "rows": [["Fanout", "256"], ["Error", "2.5e-4"]] }
```

> **Host:** As the chapter shows, this toy example skips write-ahead logging and checks a split probability of 2.5e-4 whenever insert_key(page, value) overflows the node capacity and pushes the median key upward into the parent page.
> **Partner:** What happens next?
> **Host:** Once the parent accepts that promoted key, both half-full sibling pages stay balanced at the same tree depth, so lookup latency stays logarithmic even after millions of random insertions arrive over time.
> **Partner:** Very cool.
