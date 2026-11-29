---
'@maratus-lib/props': patch
---

`mergeRefs` now returns the same callback when given the same refs in the same order, so React no longer detaches and re-attaches merged refs on every render. Callbacks are cached in `WeakMap`s keyed by ref, so a cached callback lasts no longer than its refs.
