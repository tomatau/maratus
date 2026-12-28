---
'@maratus-registry/boolean-control': minor
'@maratus-registry/choice-control': minor
'@maratus/manifest': patch
---

`BooleanControl`, and `ChoiceControl` in `select` mode, no longer accept `aria-disabled`. It announced a disabled control that still worked. Pass `disabled` to `BooleanControl`, or set `disabled` on the select itself.
