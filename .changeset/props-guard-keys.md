---
'@maratus-lib/props': minor
---

`suppressActivation(props, true, { guardKeys: true })` adds both key handlers even when the input supplies neither. The added guards cancel Enter and Space when invoked and skip the supplied key handler for those keys. Without the option, suppression behaves as before.
