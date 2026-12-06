---
'@maratus-registry/button': patch
---

A native button with the HTML `disabled` attribute no longer also carries `aria-disabled`, which the attribute already conveys. Focusable disabled buttons and custom roots keep `aria-disabled="true"`.
