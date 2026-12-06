---
'@maratus-registry/button': minor
---

Loading custom roots cancel clicks, Enter, and Space, and skip consumer activation handlers. Loading native buttons do the same and let other keys keep their browser behaviour, including Tab.

Loading overrides the composed activation handlers. A React adapter must forward the composed handlers, honour click cancellation, and avoid falling back to adapter activation handlers when Button suppresses them.

A negative `tabIndex` becomes `0` on any focusable disabled root, including intrinsic roots.
