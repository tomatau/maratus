---
'@maratus-registry/link': minor
'@maratus/manifest': patch
---

Names link's types by root, as button does:

- Replace `UseLinkOptions<'native'>`, `UseLinkOptions<'custom'>`, and `UseLinkOptions<'area'>` with `NativeLinkOptions`, `CustomLinkOptions`, and `AreaLinkOptions`. `UseLinkOptions` is now the union of all three.
- For a React component root, replace `UseLinkOptions<Mode, Root>` with `ReactRootLinkOptions<Root, Mode>`, and `UseLinkResult<Mode, Root>` with `UseReactRootLinkResult<Root, Mode>`.
- `UseLinkResult` without a mode now covers every mode. Use `UseLinkResult<'native'>` for an anchor.
- Remove any import of `LinkDisabledBehavior`.
