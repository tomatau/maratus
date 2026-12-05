---
'@maratus-registry/link': patch
---

Omit hyperlink-only attributes from intrinsic anchors and intrinsic image-map areas without a destination. Omit author naming attributes when either root keeps its implicit generic role.

An empty area `href` counts as absent. An anchor with an empty `href` remains a hyperlink. Loading intrinsic placeholder anchors without a non-blank authored role preserve any supplied `aria-disabled` and omit the attribute when no value is supplied.

Native and area React roots can derive their destination from an adapter prop such as `to`. They preserve supplied hyperlink and naming props when `href` is absent, subject to the existing native loading rules.
