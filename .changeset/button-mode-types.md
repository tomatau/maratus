---
'@maratus-registry/button': minor
'@maratus/manifest': patch
---

`useButton`'s types now follow its mode. `UseButtonProps` is renamed to `UseButtonOptions`; rename any import of it. `UseButtonOptions<'custom'>` takes global attributes only, so passing a native button-only attribute such as `type` or `form` with `mode: 'custom'` is now a type error, and its `buttonProps` carry a ref callback that spreads on any element. The entry point also exports `ButtonMode`, `NativeButtonRootProps`, and `CustomButtonRootProps`. The button now depends on `@maratus-lib/props`.
