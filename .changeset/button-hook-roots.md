---
'@maratus-registry/button': minor
---

- `Button` and `useButton` both accept `as` and compose the same root props. Intrinsic roots infer their mode: `button` is native and any other tag is custom. React component roots require `mode` in their types, and are treated as `native` at runtime without one.
- Replace mode-only hook calls with `as`. Use `useButton({ as: 'span' })` for a custom root, and `useButton({})` or `useButton({ as: 'button' })` for a native button. `mode` now applies only to React component roots. `useButton` ignores it elsewhere, so JavaScript callers must make the same change.
- `useButton` rejects an un-narrowed `ElementType` and a union mixing intrinsic and React roots. Narrow the root, or render `Button` with typed props.
- React adapters can take their own props, such as a router's `to`, and receive them in the composed prop bag. Custom intrinsic roots reject native-only button attributes in their types and strip them at runtime. A React root keeps them, since it may declare them itself.
- `ButtonProps` is now root-aware. The hook types are named by root:
  - `NativeButtonOptions` replaces `ButtonBaseProps`, and `CustomButtonOptions` and `ReactRootButtonOptions` cover the other roots.
  - `UseButtonOptions` is now the union of the native and custom options, and takes no type parameters.
  - `UseButtonResult` takes only a mode, and defaults to either mode. `UseReactRootButtonResult` types a React root's result.
- Custom roots are limited to non-interactive elements. Use `Link` for navigation. Use `mode="native"` for adapters that render a native button.
