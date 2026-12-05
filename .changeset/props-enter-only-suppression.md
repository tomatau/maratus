---
'@maratus-lib/props': minor
---

When suppressed, `activateOnEnter` skips consumer Enter handlers and cancels Enter on keydown and keyup, including when a handler is absent. Space and other keys reach consumer handlers with their default behaviour intact. Pointer activation remains suppressed.
