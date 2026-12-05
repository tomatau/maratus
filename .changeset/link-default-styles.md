---
'@maratus-registry/link': minor
'@maratus/manifest': patch
---

Link applies focus styles only to the focused root. Previously, every link took the focus colour while the keyboard was in use. Set `--ara-border-nav-focus-style` in the theme, or `--ara-link-focus-style` on a link, to change the outline style. Link uses a solid outline when the style token is unset. Themes can now set the foreground and all underline properties independently for base, hover, focus, and loading. Existing navigation foreground tokens still apply. The new decoration tokens let themes define a loading cue such as a dashed underline.

With the decoration tokens unset, navigable anchors retain the browser's underline. A custom root or an anchor whose destination is removed during loading needs a decoration line token to show an underline without native hyperlink styling.

The underline fallback uses `revert`, which skips author styles, including CSS resets. A reset such as `a { text-decoration: inherit }` no longer removes the underline from Link. To remove it, set the decoration line tokens for all four states to `none`.
