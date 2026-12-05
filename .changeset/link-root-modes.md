---
'@maratus-registry/link': minor
---

- `Link` and `useLink` both accept `as` and compose the same root props. Intrinsic roots infer their mode. React component roots require `mode` in their types, and are treated as `native` at runtime without one.
- Replace mode-only hook calls with `as`. Use `useLink({ as: 'span' })` for custom semantics, `useLink({ as: 'area' })` for image maps, and `useLink({})` or `useLink({ as: 'a' })` for native anchors. `mode` now applies only to React component roots. `useLink` ignores it elsewhere, so JavaScript callers must make the same change.
- `as="area"` uses native image-map semantics. It drops the generated role, tab stop, and default class, and excludes loading options. The consumer supplies styling and the focus ring.
- Custom intrinsic roots reject native-only hyperlink and image-map attributes in their types and strip them at runtime.
- The package entry point exports `LinkMode`, `LinkDisabledBehavior`, `UseLinkOptions`, `NativeLinkRootProps`, `CustomLinkRootProps`, and `AreaLinkRootProps`. `LinkProps` and `UseLinkResult` are now root- and mode-aware, respectively. `Link.tsx` and `useLink.ts` no longer export types. Import `LinkProps`, `LinkMode`, and `UseLinkResult` from the entry point, and replace `UseLinkProps` with `UseLinkOptions`. `LinkBaseProps` moves to `Link.types.ts`.
