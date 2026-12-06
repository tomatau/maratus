---
'@maratus-lib/props': minor
---

`suppressActivation` and `preventNativeChange` return types follow their input. A union of props keeps each member's own props, and key handlers take the event type of any supplied handler. Passing `false` to `suppressActivation` preserves the input type. Passing `true` with `{ guardKeys: true }` makes both key handlers required. The general overload keeps a supplied callable key handler required and types any other as optional. A pointer handler the input required, such as `onClick`, can become optional in the result. `preventNativeChange` returns a union of its unchanged, readonly, and focusable disabled results, so code that relied on `TProps & ActivationBehaviorHandlers` may need to narrow.
