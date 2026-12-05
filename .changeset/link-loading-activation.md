---
'@maratus-registry/link': minor
---

Loading anchors and custom links cancel primary click, middle-click, and Enter. They skip consumer activation handlers and let other keys keep their browser behaviour, including Space scrolling and Tab navigation.

Loading anchors with a supplied destination drop their hyperlink attributes and leave sequential focus by default. Set `disabledBehavior="focusable"` to keep the default tab stop or an authored `tabIndex`. A loading custom root preserves an authored `tabIndex`. Without one, its default is `-1` for `"native"` or `0` for `"focusable"`.
