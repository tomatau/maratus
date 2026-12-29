---
'@maratus-registry/field': minor
'@maratus-registry/boolean-control': patch
'@maratus-registry/choice-control': patch
'@maratus-registry/choices-control': patch
'@maratus/manifest': patch
---

`field` now styles every property of its invalid, loading, and readonly states:

- `FieldControl` takes its background and shadow in each state, and its readonly border colour, from new component tokens, such as `--ara-field-control-bg--invalid`. They map to theme tokens, such as `--ara-color-control-bg--invalid`, so set those if your theme styles the base control.
- `Label` has an empty `data-invalid` attribute while the field has visible errors. `--ara-field-label-fg--invalid` colours it, and defaults to the usual label colour.

When states overlap, controls now take their loading styles first, then disabled, readonly, and invalid. To style the two together, select both hooks, such as `[data-loading][aria-readonly='true']`.
