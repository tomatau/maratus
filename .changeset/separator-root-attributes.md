---
'@maratus-registry/separator': patch
'@maratus/manifest': patch
---

- `Separator` no longer renders `as` as an HTML attribute.
- A vertical `<Separator as="hr">` now sets `aria-orientation="vertical"`. The `orientation` prop alone sets `aria-orientation`, so a consumer's own value no longer applies.
