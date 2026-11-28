# Roving focus

`useRovingFocus` answers "Which item does `Tab` reach?" for a composite widget,
such as a radio group or a listbox. One item is the widget's tab stop, and the
widget's navigation keys move focus between its items. The tab stop lives in
the DOM, not in React state.

- How focus arrived, by keyboard or pointer, is a question for
  [`focus-modality`](../focus-modality).
- Trapping and restoring focus across a dialog or overlay belongs to the layer
  that owns it.

The package's rules are in [`requirements.md`](requirements.md).
