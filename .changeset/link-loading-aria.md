---
'@maratus-registry/link': patch
---

Loading anchors with a supplied destination preserve their naming inputs and expose disabled semantics after Link removes `href`. They retain a permitted authored role or receive `role="link"`. Loading custom links expose `aria-disabled="true"` with their link role.

On anchor and custom roots, a consumer-supplied `aria-busy` takes precedence over the loading default without re-enabling activation. Idle links now keep consumer-supplied `aria-busy` and `aria-disabled`, which Link previously removed.
