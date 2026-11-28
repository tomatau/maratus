# ChoiceControl Requirements

## Scope

### Surfaces

- `ChoiceControl`
- `useChoiceControl`

### Current scope

- Native single-select fields
- Native radio groups in a `role="radiogroup"` container
- Custom radio items in a `role="radiogroup"` container
- Custom single-select listbox fields
- Accessible field labels, descriptions, and error relationships.
- Field-level required, readonly, and loading state translation
- Reporting browser-detected and consumer-defined validation errors.
- Default styles with `--ara-choice-control-*` tokens for the root and its items: hover, focus, checked, selected, disabled, invalid, readonly, and loading.
- Keyboard focus and selection on custom radio items and listbox options.

### Potential scope

- Active descendant focus management.
- A `data-focus-visible` styling hook.
- Controlled or uncontrolled value state
- Single-select widget wrappers
- Native radio grouping with a `<fieldset>` and its first child `<legend>` as the group caption.

## Accessibility Requirements

### Given Any Root

| ID      | Level  | Requirement                                                                                                                                              | Source                                                            | Surfaces      | Applicability |
| ------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------- | ------------- |
| REQ-025 | MUST   | When the field has a description, the select, radiogroup, or listbox root's `aria-describedby` must reference it.                                        | WAI-ARIA 1.2 `aria-describedby`; WCAG 2.2 SC 1.3.1                | ChoiceControl | Current       |
| REQ-032 | MUST   | When the field is loading, the select, radiogroup, or listbox root must have `aria-busy="true"`.                                                         | WAI-ARIA 1.2 `aria-busy`; GPRD-008                                | ChoiceControl | Current       |
| REQ-036 | MUST   | When the field is loading, the `role="radiogroup"` or `role="listbox"` container must have `aria-disabled="true"`.                                       | WAI-ARIA 1.2 `aria-disabled`; GPRD-008                            | ChoiceControl | Current       |
| REQ-037 | MUST   | When the field is loading, each custom radio item and listbox option must have `aria-disabled="true"`.                                                   | WAI-ARIA 1.2 `aria-disabled`; GPRD-008                            | ChoiceControl | Current       |
| REQ-050 | MUST   | When the field has visible errors, the select, radiogroup, or listbox root must have `aria-invalid="true"`.                                              | WAI-ARIA 1.2 `aria-invalid`; WCAG 2.2 SC 3.3.1; WCAG 2.2 SC 4.1.2 | ChoiceControl | Current       |
| REQ-051 | MUST   | When the field has visible errors, the select, radiogroup, or listbox root's `aria-errormessage` must reference the error message.                       | WAI-ARIA 1.2 `aria-errormessage`; WCAG 2.2 SC 3.3.1               | ChoiceControl | Current       |
| REQ-052 | SHOULD | When the field is readonly, the select, native radios, custom radio items, and listbox options should not be disabled, so users can still navigate them. | WAI-ARIA 1.2 `aria-readonly`                                      | ChoiceControl | Current       |
| REQ-053 | MUST   | When the field has no visible errors, the select, radiogroup, or listbox root must not have `aria-errormessage`.                                         | WAI-ARIA 1.2 `aria-errormessage`; WCAG 2.2 SC 4.1.2               | ChoiceControl | Current       |
| REQ-072 | MUST   | When the select or an item has keyboard focus, the default focus styles apply through `:focus-visible`.                                                  | WCAG 2.2 SC 2.4.7; Selectors Level 4 `:focus-visible`             | ChoiceControl | Current       |
| REQ-073 | SHOULD | Pointer focus alone does not apply the default focus styles to the select or an item.                                                                    | Selectors Level 4 `:focus-visible`                                | ChoiceControl | Current       |

### Given Native Select Element

| ID      | Level  | Requirement                                                                                                                                                                                              | Source                                                                               | Surfaces      | Applicability |
| ------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------- | ------------- |
| REQ-001 | MUST   | The label's `for` must match the select's `id`.                                                                                                                                                          | HTML Standard `label`; HTML Standard `select`; WCAG 2.2 SC 1.3.1; WCAG 2.2 SC 3.3.2  | ChoiceControl | Current       |
| REQ-003 | MUST   | A required select must have the `required` attribute.                                                                                                                                                    | HTML Standard `select`; HTML Standard form control infrastructure; WCAG 2.2 SC 3.3.2 | ChoiceControl | Current       |
| REQ-004 | SHOULD | Omit an explicit `role`.                                                                                                                                                                                 | ARIA in HTML `select`; WCAG 2.2 SC 4.1.2                                             | ChoiceControl | Current       |
| REQ-005 | SHOULD | Omit `aria-required` when `required` is present.                                                                                                                                                         | HTML Standard `select`; WAI-ARIA 1.2 `aria-required`; WCAG 2.2 SC 4.1.2              | ChoiceControl | Current       |
| REQ-006 | MUST   | When the field is readonly, the select must have `aria-readonly="true"`. Setting the field readonly declares that the consumer's composition keeps the value unchanged under pointer and keyboard input. | WAI-ARIA 1.2 `aria-readonly`; ARIA in HTML `select`                                  | ChoiceControl | Current       |
| REQ-033 | MUST   | When the field is loading, the select must have `disabled`.                                                                                                                                              | HTML Standard disabled form controls; GPRD-008                                       | ChoiceControl | Current       |
| REQ-034 | SHOULD | When the field is loading, the select should not have `aria-disabled`.                                                                                                                                   | ARIA in HTML `disabled` attribute                                                    | ChoiceControl | Current       |
| REQ-038 | MUST   | Pointer interaction can pick any enabled option of an enabled, editable select (the field is not readonly), and picking it clears the previous selection.                                                | HTML Standard `select`                                                               | ChoiceControl | Current       |
| REQ-039 | MUST   | Keyboard users can pick any enabled option of an editable select (the field is not readonly) using the browser's native select interaction.                                                              | WCAG 2.2 SC 2.1.1                                                                    | ChoiceControl | Current       |
| REQ-040 | MUST   | Pointer interaction cannot change a disabled select.                                                                                                                                                     | HTML Standard `select`; HTML Standard disabled form controls                         | ChoiceControl | Current       |
| REQ-041 | MUST   | Keyboard interaction cannot change a disabled select.                                                                                                                                                    | HTML Standard `select`; HTML Standard disabled form controls                         | ChoiceControl | Current       |

### Given Native Radio Group

| ID      | Level  | Requirement                                                                                                                                                                                          | Source                                                                                        | Surfaces      | Applicability |
| ------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------- | ------------- |
| REQ-007 | MUST   | The radios' grouping must be programmatically determinable. Current: a `role="radiogroup"` container. Allowed alternative: a `fieldset` whose first child `legend` is the group caption (Potential). | WCAG 2.2 SC 1.3.1; WAI-ARIA 1.2 `radiogroup`; HTML Standard `fieldset`                        | ChoiceControl | Current       |
| REQ-008 | MUST   | The group's `aria-labelledby` must reference the field label's `id`.                                                                                                                                 | WAI-ARIA 1.2 `aria-labelledby`; WCAG 2.2 SC 1.3.1; WCAG 2.2 SC 3.3.2                          | ChoiceControl | Current       |
| REQ-009 | MUST   | Each option must be an `input` with `type="radio"`.                                                                                                                                                  | HTML Standard radio state; WCAG 2.2 SC 4.1.2                                                  | ChoiceControl | Current       |
| REQ-010 | SHOULD | Omit an explicit `role` on each radio.                                                                                                                                                               | ARIA in HTML `input type=radio`; WCAG 2.2 SC 4.1.2                                            | ChoiceControl | Current       |
| REQ-011 | MUST   | The radios must share the same `name`.                                                                                                                                                               | HTML Standard radio state; HTML Standard form control infrastructure                          | ChoiceControl | Current       |
| REQ-012 | MUST   | Each radio must preserve its submitted `value`.                                                                                                                                                      | HTML Standard radio state; HTML Standard form control infrastructure                          | ChoiceControl | Current       |
| REQ-013 | MUST   | The selected radio's `checked` property must be `true`, and the others' must be `false`.                                                                                                             | HTML Standard radio state; WCAG 2.2 SC 4.1.2                                                  | ChoiceControl | Current       |
| REQ-014 | MUST   | When the group is required, each radio must have the `required` attribute.                                                                                                                           | HTML Standard radio state; HTML Standard form control infrastructure; WCAG 2.2 SC 3.3.2       | ChoiceControl | Current       |
| REQ-015 | MUST   | When a radio is disabled and `disabledBehavior` is `native`, it must have the `disabled` attribute.                                                                                                  | HTML Standard radio state; HTML Standard form control infrastructure; WCAG 2.2 SC 4.1.2       | ChoiceControl | Current       |
| REQ-021 | MUST   | When pointer activation selects a radio in an editable group (the field is not readonly), the previous selection in the same group clears.                                                           | HTML Standard `input`; HTML Standard radio state                                              | ChoiceControl | Current       |
| REQ-022 | MUST   | Keyboard users can select any enabled radio in an editable group (the field is not readonly) using the browser's native radio interaction.                                                           | WCAG 2.2 SC 2.1.1                                                                             | ChoiceControl | Current       |
| REQ-023 | MUST   | Clicking a disabled radio cannot select it, whatever its `disabledBehavior`.                                                                                                                         | HTML Standard disabled form controls; WAI-ARIA 1.2 `aria-disabled`                            | ChoiceControl | Current       |
| REQ-024 | MUST   | Keyboard interaction cannot select a disabled radio, whatever its `disabledBehavior`.                                                                                                                | HTML Standard disabled form controls; WAI-ARIA 1.2 `aria-disabled`                            | ChoiceControl | Current       |
| REQ-026 | MUST   | Native radios must not have the `readonly` attribute.                                                                                                                                                | HTML Standard radio state                                                                     | ChoiceControl | Current       |
| REQ-027 | MUST   | When the field is readonly, the `role="radiogroup"` container must have `aria-readonly="true"`.                                                                                                      | WAI-ARIA 1.2 `radiogroup`; WAI-ARIA 1.2 `aria-readonly`                                       | ChoiceControl | Current       |
| REQ-035 | MUST   | When the field is loading and `disabledBehavior` is `native`, each native radio must have `disabled`.                                                                                                | HTML Standard disabled form controls; GPRD-008                                                | ChoiceControl | Current       |
| REQ-043 | MUST   | When the field is required, the `role="radiogroup"` container must have `aria-required="true"`.                                                                                                      | WAI-ARIA 1.2 `radiogroup`; WAI-ARIA 1.2 `aria-required`; WCAG 2.2 SC 3.3.2; WCAG 2.2 SC 4.1.2 | ChoiceControl | Current       |
| REQ-054 | MUST   | When the field is readonly, pointer interaction leaves the radios' `checked` state unchanged and fires no `change` event.                                                                            | WAI-ARIA 1.2 `aria-readonly`                                                                  | ChoiceControl | Current       |
| REQ-055 | MUST   | When the field is readonly, keyboard interaction leaves the radios' `checked` state unchanged and fires no `change` event, while arrow keys still move focus.                                        | WAI-ARIA 1.2 `aria-readonly`                                                                  | ChoiceControl | Current       |
| REQ-060 | MUST   | When a radio is disabled or the field is loading and `disabledBehavior` is `focusable`, the radio must have `aria-disabled="true"`.                                                                  | WAI-ARIA 1.2 `aria-disabled`; WCAG 2.2 SC 4.1.2                                               | ChoiceControl | Current       |
| REQ-061 | MUST   | When a radio is disabled or the field is loading and `disabledBehavior` is `focusable`, `Tab` still moves focus away from it.                                                                        | WCAG 2.2 SC 2.1.2                                                                             | ChoiceControl | Current       |

### Given Custom Radio Items

The hook supplies the role, states, focus, and activation; the consumer updates `isSelected` (PRD-004). REQ-007, REQ-008, REQ-027, and REQ-043 cover the `role="radiogroup"` container in this mode.

| ID      | Level | Requirement                                                                                                                                                                          | Source                                                                         | Surfaces      | Applicability |
| ------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------- | ------------- |
| REQ-028 | MUST  | Each custom radio item must have `role="radio"`.                                                                                                                                     | WAI-ARIA 1.2 `radio`; WCAG 2.2 SC 4.1.2                                        | ChoiceControl | Current       |
| REQ-029 | MUST  | The selected custom radio item must have `aria-checked="true"`, and the others must have `aria-checked="false"`.                                                                     | WAI-ARIA 1.2 `radio`; WAI-ARIA 1.2 `aria-checked`; WCAG 2.2 SC 4.1.2           | ChoiceControl | Current       |
| REQ-030 | MUST  | A disabled custom radio item must have `aria-disabled="true"`.                                                                                                                       | WAI-ARIA 1.2 `radio`; WAI-ARIA 1.2 `aria-disabled`; WCAG 2.2 SC 4.1.2          | ChoiceControl | Current       |
| REQ-056 | MUST  | When the field is readonly, pointer interaction cannot activate a custom radio item.                                                                                                 | WAI-ARIA 1.2 `aria-readonly`                                                   | ChoiceControl | Current       |
| REQ-057 | MUST  | When the field is readonly, keyboard interaction cannot activate a custom radio item.                                                                                                | WAI-ARIA 1.2 `aria-readonly`                                                   | ChoiceControl | Current       |
| REQ-062 | MUST  | The selected custom radio item, or the first enabled item when none is selected, must be the group's only tab stop, with `tabindex="0"`; every other item must have `tabindex="-1"`. | APG radio group keyboard interaction; APG roving `tabindex`; WCAG 2.2 SC 2.1.1 | ChoiceControl | Current       |
| REQ-063 | MUST  | When a custom radio item has focus, `Right Arrow` and `Down Arrow` move focus to the next item and select it, wrapping from the last item to the first.                              | APG radio group keyboard interaction; WCAG 2.2 SC 2.1.1                        | ChoiceControl | Current       |
| REQ-064 | MUST  | When a custom radio item has focus, `Left Arrow` and `Up Arrow` move focus to the previous item and select it, wrapping from the first item to the last.                             | APG radio group keyboard interaction; WCAG 2.2 SC 2.1.1                        | ChoiceControl | Current       |
| REQ-065 | MUST  | When a custom radio item has focus and is not selected, `Space` selects it, calling the consumer's `onClick`.                                                                        | APG radio group keyboard interaction; WCAG 2.2 SC 2.1.1                        | ChoiceControl | Current       |
| REQ-066 | MUST  | Arrow keys skip a natively disabled custom radio item, and while the field is loading they select nothing.                                                                           | HTML Standard disabled form controls; WAI-ARIA 1.2 `aria-disabled`; GPRD-008   | ChoiceControl | Current       |

### Given Custom Listbox

The hook supplies the role, states, focus, and activation; the consumer updates `isSelected` (PRD-004).

| ID      | Level  | Requirement                                                                                                                                                                     | Source                                                                                     | Surfaces      | Applicability |
| ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------- | ------------- |
| REQ-016 | MUST   | The listbox must have `role="listbox"`.                                                                                                                                         | WAI-ARIA 1.2 `listbox`; WCAG 2.2 SC 4.1.2                                                  | ChoiceControl | Current       |
| REQ-017 | MUST   | The listbox's `aria-labelledby` must reference its label.                                                                                                                       | WAI-ARIA 1.2 `aria-labelledby`; WCAG 2.2 SC 1.3.1; WCAG 2.2 SC 3.3.2                       | ChoiceControl | Current       |
| REQ-018 | MUST   | Each option must have `role="option"`.                                                                                                                                          | WAI-ARIA 1.2 `option`; WCAG 2.2 SC 4.1.2                                                   | ChoiceControl | Current       |
| REQ-019 | MUST   | The selected option must have `aria-selected="true"`, and the others must have `aria-selected="false"`.                                                                         | WAI-ARIA 1.2 `option`; WAI-ARIA 1.2 `aria-selected`; WCAG 2.2 SC 4.1.2                     | ChoiceControl | Current       |
| REQ-020 | MUST   | A disabled option must have `aria-disabled="true"`.                                                                                                                             | WAI-ARIA 1.2 `aria-disabled`; WCAG 2.2 SC 4.1.2                                            | ChoiceControl | Current       |
| REQ-044 | MUST   | When the field is required, the `role="listbox"` container must have `aria-required="true"`.                                                                                    | WAI-ARIA 1.2 `listbox`; WAI-ARIA 1.2 `aria-required`; WCAG 2.2 SC 3.3.2; WCAG 2.2 SC 4.1.2 | ChoiceControl | Current       |
| REQ-049 | MUST   | When the field is readonly, the `role="listbox"` container must have `aria-readonly="true"`.                                                                                    | WAI-ARIA 1.2 `listbox`; WAI-ARIA 1.2 `aria-readonly`                                       | ChoiceControl | Current       |
| REQ-058 | MUST   | When the field is readonly, pointer interaction cannot activate a listbox option.                                                                                               | WAI-ARIA 1.2 `aria-readonly`                                                               | ChoiceControl | Current       |
| REQ-059 | MUST   | When the field is readonly, keyboard interaction cannot activate a listbox option.                                                                                              | WAI-ARIA 1.2 `aria-readonly`                                                               | ChoiceControl | Current       |
| REQ-067 | MUST   | The selected option, or the first enabled option when none is selected, must be the listbox's only tab stop, with `tabindex="0"`; every other option must have `tabindex="-1"`. | APG listbox keyboard interaction; APG roving `tabindex`; WCAG 2.2 SC 2.1.1                 | ChoiceControl | Current       |
| REQ-068 | MUST   | When an option has focus, `Down Arrow` moves focus to the next option, and does nothing on the last.                                                                            | APG listbox keyboard interaction; WCAG 2.2 SC 2.1.1                                        | ChoiceControl | Current       |
| REQ-069 | MUST   | When an option has focus, `Up Arrow` moves focus to the previous option, and does nothing on the first.                                                                         | APG listbox keyboard interaction; WCAG 2.2 SC 2.1.1                                        | ChoiceControl | Current       |
| REQ-070 | SHOULD | When an option has focus, `Home` moves focus to the first option and `End` to the last.                                                                                         | APG listbox keyboard interaction (strongly recommended past five options)                  | ChoiceControl | Current       |
| REQ-071 | MUST   | Arrow keys, `Home`, and `End` skip a natively disabled option, and while the field is loading they select nothing.                                                              | HTML Standard disabled form controls; WAI-ARIA 1.2 `aria-disabled`; GPRD-008               | ChoiceControl | Current       |

## Prospective

Area: alignment with `docs/ARCHITECTURE.md` and `docs/COMPONENTS.md`. Discovered from those docs; no IDs until confirmed.

| Section              | Level  | Requirement                                                                                                                              | Source                                                       | Surfaces      | Applicability | Changes         |
| -------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------- | ------------- | --------------- |
| Given Custom Listbox | SHOULD | When the listbox has `aria-orientation="horizontal"`, `Right Arrow` and `Left Arrow` move focus in place of `Down Arrow` and `Up Arrow`. | APG listbox keyboard interaction                             | ChoiceControl | Potential     | New; a later PR |
| Given Custom Listbox | SHOULD | Typing a character moves focus to the next option whose name starts with it, and typing in quick succession matches the typed string.    | APG listbox keyboard interaction (type-ahead is recommended) | ChoiceControl | Potential     | New; a later PR |

## Product Requirements

| ID      | Requirement                                                                                                                                                                                                                                                                                             | Surfaces         | Applicability |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------- |
| PRD-001 | Export `ChoiceControl`, `useChoiceControl`, and their public types from the choice-control package entry point.                                                                                                                                                                                         | ChoiceControl    | Current       |
| PRD-002 | Support native select and radio composition as the primary single-choice authoring path.                                                                                                                                                                                                                | ChoiceControl    | Current       |
| PRD-003 | Support custom listbox composition for consumers that need non-native single-choice widgets.                                                                                                                                                                                                            | ChoiceControl    | Current       |
| PRD-004 | `ChoiceControl` holds no value state: selection renders only from the consumer's `checked`, `value`, or `isSelected`.                                                                                                                                                                                   | ChoiceControl    | Current       |
| PRD-005 | Native radio composition does not accept HTML `readonly` as an item option.                                                                                                                                                                                                                             | ChoiceControl    | Current       |
| PRD-007 | When the field is readonly, `ChoiceControl` passes consumer `onChange` handlers to the select, so a controlled consumer can keep its value.                                                                                                                                                             | ChoiceControl    | Current       |
| PRD-008 | When a consumer passes `readOnly` to `ChoiceControl` or a native radio option, `ChoiceControl` should strip it from the rendered props and, in development, warn that HTML `readonly` does not apply to these controls and point to `FieldRoot`'s `isReadOnly`.                                         | ChoiceControl    | Current       |
| PRD-009 | Native single-choice render props must be available during server rendering.                                                                                                                                                                                                                            | ChoiceControl    | Current       |
| PRD-010 | `ChoiceControl` passes `useChoiceControl`'s result to its children, so the hook meets every `ChoiceControl` requirement.                                                                                                                                                                                | useChoiceControl | Current       |
| PRD-011 | When the field is loading, `ChoiceControl` must not call consumer pointer activation handlers, or consumer key handlers for Enter and Space, passed to a custom root or item; the same holds for a disabled item (GPRD-008).                                                                            | ChoiceControl    | Current       |
| PRD-012 | The select's `name` must match the configured field name.                                                                                                                                                                                                                                               | ChoiceControl    | Current       |
| PRD-013 | When the select fires `change`, `blur`, or `invalid` and `FieldRoot` has no `activeErrors`, the field's active errors must follow the select's `ValidityState`.                                                                                                                                         | ChoiceControl    | Current       |
| PRD-014 | When a native radio fires `change`, `blur`, or `invalid` and `FieldRoot` has no `activeErrors`, the field's active errors must follow that radio's `ValidityState`.                                                                                                                                     | ChoiceControl    | Current       |
| PRD-015 | When a consumer reports a validation error for a custom radio group or listbox through a validity handler's second argument and `FieldRoot` has no `activeErrors`, the field must treat it as an active error; once the field's `errorPolicy` makes it visible, the root must meet REQ-050 and REQ-051. | ChoiceControl    | Current       |
| PRD-016 | Custom radio items must not have `aria-required`.[^radio-aria-required]                                                                                                                                                                                                                                 | ChoiceControl    | Current       |
| PRD-017 | Radios and custom items take a `disabled` option, the platform name, and write it as the `disabled` attribute on a native radio, or as `aria-disabled="true"` when `disabledBehavior` is `focusable` or on a custom radio item or listbox option, which never has a `disabled` attribute.               | ChoiceControl    | Current       |
| PRD-018 | `useChoiceControl` takes `disabledBehavior: 'native' \| 'focusable'`, defaulting to `native`; it applies to a disabled radio, custom radio item, or listbox option, and to every one while the field is loading (GPRD-008, GPRD-011).                                                                   | ChoiceControl    | Current       |
| PRD-019 | When `disabledBehavior` is `focusable`, a disabled or loading radio has no `disabled` attribute, so it stays focusable.                                                                                                                                                                                 | ChoiceControl    | Current       |
| PRD-020 | When `disabledBehavior` is `focusable`, a disabled or loading radio does not call the consumer's `onClick` or `onChange`, as a disabled radio receives no `click` (GPRD-008).                                                                                                                           | ChoiceControl    | Current       |
| PRD-021 | When `disabledBehavior` is `focusable`, a disabled or loading radio stays out of constraint validation, as a disabled radio does, by having no `required` attribute.                                                                                                                                    | ChoiceControl    | Current       |
| PRD-022 | When `disabledBehavior` is `focusable`, a disabled or loading radio keeps its `name`, so arrow keys still reach it within its group; unlike a disabled radio, it submits its value if the consumer checks it.                                                                                           | ChoiceControl    | Current       |
| PRD-023 | The select keeps the `disabled` attribute while the field is loading, whatever `disabledBehavior` is, since the hook cannot cancel a select's change.                                                                                                                                                   | ChoiceControl    | Current       |
| PRD-024 | When `disabledBehavior` is `focusable`, arrow keys reach a disabled or loading custom radio item without selecting it, as they do a focusable disabled native radio.                                                                                                                                    | ChoiceControl    | Current       |
| PRD-025 | When the field is readonly, arrow keys move focus between custom radio items without changing the selection.                                                                                                                                                                                            | ChoiceControl    | Current       |
| PRD-026 | Arrow-key movement and `Space` run the consumer's key handler first, and do nothing when that handler prevents default (GPRD-009, GPRD-010).                                                                                                                                                            | ChoiceControl    | Current       |
| PRD-027 | A custom radio item selects on `Space` and arrow keys only; `Enter` does not select it, as the APG gives it no role outside a toolbar.                                                                                                                                                                  | ChoiceControl    | Current       |
| PRD-028 | When a custom radio item has keyboard focus, `Space` and the arrow keys do not scroll the page.                                                                                                                                                                                                         | ChoiceControl    | Current       |
| PRD-029 | The roving `tabindex` on custom radio items and listbox options adds no React state, and a render writes `tabindex` only to the items whose tab stop changed.                                                                                                                                           | ChoiceControl    | Current       |
| PRD-030 | In the single-select listbox, selection follows focus: moving focus to an option selects it, as in the radio items.                                                                                                                                                                                     | ChoiceControl    | Current       |
| PRD-031 | When an option has focus and is not selected, `Space` selects it, calling the consumer's `onClick`; `Enter` does not.                                                                                                                                                                                   | ChoiceControl    | Current       |
| PRD-032 | When `disabledBehavior` is `focusable`, arrow keys, `Home`, and `End` reach a disabled or loading option without selecting it.                                                                                                                                                                          | ChoiceControl    | Current       |
| PRD-033 | When the field is readonly, arrow keys, `Home`, and `End` move focus between options without changing the selection.                                                                                                                                                                                    | ChoiceControl    | Current       |
| PRD-034 | Keyboard movement and `Space` on an option run the consumer's key handler first, and do nothing when that handler prevents default (GPRD-009, GPRD-010).                                                                                                                                                | ChoiceControl    | Current       |
| PRD-035 | When an option has keyboard focus, `Space`, the arrow keys, `Home`, and `End` do not scroll the page.                                                                                                                                                                                                   | ChoiceControl    | Current       |
| PRD-036 | Every item takes its CSS `appearance` from `--ara-choice-control-item-appearance`, which defaults to `auto`, so the browser draws a native radio until a consumer sets `none`.                                                                                                                          | ChoiceControl    | Current       |
| PRD-037 | A native radio's `accent-color` comes from `--ara-choice-control-item-bg--checked`, so its checked fill follows the checked token while the browser draws it.                                                                                                                                           | ChoiceControl    | Current       |
| PRD-038 | The select and each item have an empty `data-focus-visible` attribute while they have keyboard focus, as a styling hook paired with `:focus-visible`.                                                                                                                                                   | ChoiceControl    | Potential     |

[^radio-aria-required]: WAI-ARIA 1.2 neither supports nor inherits `aria-required` on `radio`. We have not found an author-level MUST NOT for unsupported attributes in WAI-ARIA 1.2 or ARIA in HTML, so the spec's own strength is unclear, and axe-core 4.11 allows `aria-required` on `radio`. The MUST is library policy, matching PRD-008 in `choices-control`: assistive technologies should not announce every item as required.

## Global Requirements

How the root [`requirements.md`](../../requirements.md) applies to this package.

| ID       | Surfaces           | Applicability |
| -------- | ------------------ | ------------- |
| GPRD-003 | `useChoiceControl` | Current       |
| GPRD-004 | `useChoiceControl` | Current       |
| GPRD-005 | `ChoiceControl`    | Current       |
| GPRD-008 | `ChoiceControl`    | Current       |
| GPRD-009 | `ChoiceControl`    | Current       |
| GPRD-010 | `ChoiceControl`    | Current       |
| GPRD-011 | `ChoiceControl`    | Current       |

## Normative Sources

- HTML Standard: [`select` element](https://html.spec.whatwg.org/multipage/form-elements.html#the-select-element)
- HTML Standard: [Radio Button state](<https://html.spec.whatwg.org/multipage/input.html#radio-button-state-(type=radio)>)
- HTML Standard: [`label` element](https://html.spec.whatwg.org/multipage/forms.html#the-label-element)
- HTML Standard: [`fieldset` element](https://html.spec.whatwg.org/#the-fieldset-element)
- HTML Standard: [`input` element](https://html.spec.whatwg.org/#the-input-element)
- HTML Standard: [Form control infrastructure](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html)
- HTML Standard: [Constraint validation](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constraints)
- HTML Standard: [Disabled form controls](https://html.spec.whatwg.org/#enabling-and-disabling-form-controls:-the-disabled-attribute)
- WAI-ARIA 1.2: [`radiogroup` role](https://www.w3.org/TR/wai-aria-1.2/#radiogroup)
- WAI-ARIA 1.2: [`listbox` role](https://www.w3.org/TR/wai-aria-1.2/#listbox)
- WAI-ARIA 1.2: [`radio` role](https://www.w3.org/TR/wai-aria-1.2/#radio)
- WAI-ARIA 1.2: [`option` role](https://www.w3.org/TR/wai-aria-1.2/#option)
- WAI-ARIA 1.2: [`aria-checked`](https://www.w3.org/TR/wai-aria-1.2/#aria-checked)
- WAI-ARIA 1.2: [`aria-describedby`](https://www.w3.org/TR/wai-aria-1.2/#aria-describedby)
- WAI-ARIA 1.2: [`aria-disabled`](https://www.w3.org/TR/wai-aria-1.2/#aria-disabled)
- WAI-ARIA 1.2: [`aria-errormessage`](https://www.w3.org/TR/wai-aria-1.2/#aria-errormessage)
- WAI-ARIA 1.2: [`aria-invalid`](https://www.w3.org/TR/wai-aria-1.2/#aria-invalid)
- WAI-ARIA 1.2: [`aria-labelledby`](https://www.w3.org/TR/wai-aria-1.2/#aria-labelledby)
- WAI-ARIA 1.2: [`aria-readonly`](https://www.w3.org/TR/wai-aria-1.2/#aria-readonly)
- WAI-ARIA 1.2: [`aria-required`](https://www.w3.org/TR/wai-aria-1.2/#aria-required)
- WAI-ARIA 1.2: [`aria-selected`](https://www.w3.org/TR/wai-aria-1.2/#aria-selected)
- ARIA in HTML: [`select` element](https://www.w3.org/TR/html-aria/#el-select)
- ARIA in HTML: [`input type=radio`](https://www.w3.org/TR/html-aria/#el-input-radio)
- ARIA in HTML: [`readonly` attribute](https://www.w3.org/TR/html-aria/#att-readonly)
- ARIA in HTML: [`disabled` attribute](https://www.w3.org/TR/html-aria/#att-disabled)
- WAI-ARIA 1.2: [`aria-busy`](https://www.w3.org/TR/wai-aria-1.2/#aria-busy)
- WCAG 2.2 SC 1.3.1: [Info and Relationships](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html)
- WCAG 2.2 SC 2.1.1: [Keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html)
- WCAG 2.2 SC 2.1.2: [No Keyboard Trap](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html)
- WCAG 2.2 SC 2.4.7: [Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- WCAG 2.2 SC 3.3.1: [Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html)
- WCAG 2.2 SC 3.3.2: [Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html)
- WCAG 2.2 SC 4.1.2: [Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html)
- APG: [Radio Group keyboard interaction](https://www.w3.org/WAI/ARIA/apg/patterns/radio/#keyboard_interaction)
- APG: [Listbox keyboard interaction](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/#keyboard_interaction)
- APG: [Managing Focus Within Components Using a Roving tabindex](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_roving_tabindex)
- Selectors Level 4: [`:focus-visible`](https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo)
