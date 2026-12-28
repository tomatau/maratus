---
'@maratus-registry/boolean-control': minor
'@maratus-registry/button': minor
'@maratus-registry/choice-control': minor
'@maratus-registry/choices-control': minor
'@maratus-registry/field': minor
'@maratus-registry/link': minor
'@maratus-registry/text-control': minor
'@maratus/manifest': patch
---

`isLoading` now only reports loading, through `aria-busy` and `data-loading`. It no longer blocks activation, disables a control, or takes it out of its form.

- To block a button, checkbox, radio, or custom item while it loads, also pass `disabled`. On a select or text input, set `disabled` on the element itself.
- `Link` and `useLink` no longer take `disabledBehavior`. A loading link keeps the `href` you give it. An anchor loading without an `href` reads as a disabled link until it gets one.
- `FieldControl` keeps an `aria-busy` or `aria-disabled` that you set.
