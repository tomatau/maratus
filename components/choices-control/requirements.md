# ChoicesControl Requirements

## Scope

### Surfaces

- `ChoicesControl`
- `useChoicesControl`

### Current scope

- Native checkbox inputs in an explicitly labelled `role="group"` container.
- Custom checkbox items in an explicitly labelled `role="group"` container.
- Custom multi-select `listbox` option props.
- Accessible field labels, descriptions, and error relationships.
- Field-level required, readonly, and loading state translation.
- Reporting browser-detected and consumer-defined validation errors.
- Default styles with `--ara-choices-control-*` tokens for the root and its items: hover, focus, checked, selected, disabled, invalid, readonly, and loading.
- Keyboard focus and toggling on custom checkbox items and listbox options.

### Potential scope

- Active descendant focus management.
- A `data-focus-visible` styling hook.
- Controlled or uncontrolled values state.
- Native multi-select wrappers.
- Native checkbox grouping with a `<fieldset>` and its first child `<legend>` as the group caption.
- Minimum and maximum selection validation helpers.

## Accessibility Requirements

### Given Any Root

| ID      | Level  | Requirement                                                                                                                                         | Source                                                | Surfaces       | Applicability |
| ------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------- | ------------- |
| REQ-015 | MUST   | When the field has a description, the group or listbox root's `aria-describedby` must reference it.                                                 | WAI-ARIA 1.2 `aria-describedby`; WCAG 2.2 SC 1.3.1    | ChoicesControl | Current       |
| REQ-026 | MUST   | When the field is loading, the `role="group"` or `role="listbox"` container must have `aria-busy="true"`.                                           | WAI-ARIA 1.2 `aria-busy`; GPRD-008                    | ChoicesControl | Current       |
| REQ-027 | MUST   | When the field is loading, the `role="group"` or `role="listbox"` container must have `aria-disabled="true"`.                                       | WAI-ARIA 1.2 `aria-disabled`; GPRD-008                | ChoicesControl | Current       |
| REQ-029 | MUST   | When the field is loading, each custom checkbox item and listbox option must have `aria-disabled="true"`.                                           | WAI-ARIA 1.2 `aria-disabled`; GPRD-008                | ChoicesControl | Current       |
| REQ-040 | SHOULD | When the field is readonly, native checkboxes, custom checkbox items, and listbox options should not be disabled, so users can still navigate them. | WAI-ARIA 1.2 `aria-readonly`                          | ChoicesControl | Current       |
| REQ-062 | MUST   | When an item has keyboard focus, the default focus styles apply through `:focus-visible`.                                                           | WCAG 2.2 SC 2.4.7; Selectors Level 4 `:focus-visible` | ChoicesControl | Current       |
| REQ-063 | SHOULD | Pointer focus alone does not apply the default focus styles to an item.                                                                             | Selectors Level 4 `:focus-visible`                    | ChoicesControl | Current       |

### Given Native Checkbox Group

| ID      | Level  | Requirement                                                                                                                                      | Source                                                                                                   | Surfaces       | Applicability |
| ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | -------------- | ------------- |
| REQ-001 | MUST   | The `role="group"` container must contain its checkbox inputs.                                                                                   | WAI-ARIA 1.2 `group`; WCAG 2.2 SC 1.3.1                                                                  | ChoicesControl | Current       |
| REQ-002 | MUST   | Each native checkbox option must render as an `input` with `type="checkbox"`.                                                                    | HTML Standard checkbox state; WCAG 2.2 SC 4.1.2                                                          | ChoicesControl | Current       |
| REQ-003 | MUST   | The group must have an accessible name from its label.                                                                                           | WAI-ARIA 1.2 `group`; WAI-ARIA 1.2 `aria-labelledby`; WCAG 2.2 SC 1.3.1                                  | ChoicesControl | Current       |
| REQ-004 | MUST   | The group must omit `aria-required`.                                                                                                             | WAI-ARIA 1.2 `aria-required`; axe-core `aria-allowed-attr`[^unsupported-attribute]                       | ChoicesControl | Current       |
| REQ-007 | MUST   | Each native checkbox must have an accessible name that identifies its option.                                                                    | WCAG 2.2 SC 4.1.2                                                                                        | ChoicesControl | Current       |
| REQ-008 | MUST   | A native checkbox's DOM `checked` state must be true for a selected option and false for an unselected option.                                   | HTML Standard checkbox state; WCAG 2.2 SC 4.1.2                                                          | ChoicesControl | Current       |
| REQ-009 | MUST   | Pointer activation toggles an enabled checkbox in an editable group (the field is not readonly).                                                 | HTML Standard `input`; HTML Standard checkbox state                                                      | ChoicesControl | Current       |
| REQ-014 | MUST   | Pointer activation of one checkbox leaves the other checkboxes' `checked` state unchanged.                                                       | HTML Standard `input`; HTML Standard checkbox state                                                      | ChoicesControl | Current       |
| REQ-010 | MUST   | Keyboard users can toggle any enabled checkbox in an editable group (the field is not readonly) using the browser's native checkbox interaction. | WCAG 2.2 SC 2.1.1                                                                                        | ChoicesControl | Current       |
| REQ-011 | MUST   | Pointer interaction cannot toggle a disabled checkbox, whatever its `disabledBehavior`.                                                          | HTML Standard disabled form controls; WAI-ARIA 1.2 `aria-disabled`                                       | ChoicesControl | Current       |
| REQ-012 | MUST   | Keyboard interaction cannot toggle a disabled checkbox, whatever its `disabledBehavior`.                                                         | HTML Standard disabled form controls; WAI-ARIA 1.2 `aria-disabled`                                       | ChoicesControl | Current       |
| REQ-016 | MUST   | A group-level selection rule must not make individual checkboxes required.                                                                       | HTML Standard checkbox state; HTML Standard constraint validation                                        | ChoicesControl | Current       |
| REQ-034 | MUST   | A native checkbox must keep a consumer-provided `required`, so a single checkbox in the group can be required on its own.                        | HTML Standard checkbox state; HTML Standard constraint validation                                        | ChoicesControl | Current       |
| REQ-017 | MUST   | When the field has visible errors, the `role="group"` container must include the error message id in `aria-describedby`.                         | WAI-ARIA 1.2 `group`; WAI-ARIA 1.2 `aria-describedby`; WCAG 2.2 SC 3.3.1                                 | ChoicesControl | Current       |
| REQ-018 | SHOULD | The `role="group"` container should omit `aria-invalid` and `aria-errormessage`, which ARIA 1.2 deprecates on `group`.                           | WAI-ARIA 1.2 `group`; WAI-ARIA 1.2 `aria-invalid`; WAI-ARIA 1.2 `aria-errormessage`                      | ChoicesControl | Current       |
| REQ-019 | MUST   | Native checkboxes must not have the `readonly` attribute.                                                                                        | HTML Standard checkbox state                                                                             | ChoicesControl | Current       |
| REQ-020 | MUST   | When the field is readonly, the `role="group"` container must omit `aria-readonly`.                                                              | WAI-ARIA 1.2 `group`; WAI-ARIA 1.2 `aria-readonly`; axe-core `aria-allowed-attr`[^unsupported-attribute] | ChoicesControl | Current       |
| REQ-028 | MUST   | When the field is loading and `disabledBehavior` is `native`, each native checkbox must have `disabled`.                                         | HTML Standard disabled form controls; GPRD-008                                                           | ChoicesControl | Current       |
| REQ-039 | MUST   | When the field is readonly, each native checkbox must have `aria-readonly="true"`.                                                               | WAI-ARIA 1.2 `aria-readonly`; ARIA in HTML `input type=checkbox`                                         | ChoicesControl | Current       |
| REQ-042 | MUST   | When the field has no visible errors, the `role="group"` container's `aria-describedby` must not reference the error message.                    | WAI-ARIA 1.2 `aria-describedby`; WCAG 2.2 SC 4.1.2                                                       | ChoicesControl | Current       |
| REQ-044 | MUST   | When the field is readonly, pointer interaction leaves each native checkbox's `checked` state unchanged and fires no `change` event.             | WAI-ARIA 1.2 `aria-readonly`                                                                             | ChoicesControl | Current       |
| REQ-045 | MUST   | When the field is readonly, keyboard interaction leaves each native checkbox's `checked` state unchanged and fires no `change` event.            | WAI-ARIA 1.2 `aria-readonly`                                                                             | ChoicesControl | Current       |
| REQ-050 | MUST   | When a checkbox is disabled or the field is loading and `disabledBehavior` is `focusable`, the checkbox must have `aria-disabled="true"`.        | WAI-ARIA 1.2 `aria-disabled`; WCAG 2.2 SC 4.1.2                                                          | ChoicesControl | Current       |
| REQ-051 | MUST   | When a checkbox is disabled or the field is loading and `disabledBehavior` is `focusable`, `Tab` still moves focus away from it.                 | WCAG 2.2 SC 2.1.2                                                                                        | ChoicesControl | Current       |

### Given Custom Checkbox Items

The hook supplies the role, states, focus, and activation; the consumer updates `isSelected` (PRD-003). REQ-001, REQ-003, REQ-004, REQ-017, REQ-018, and REQ-020 cover the `role="group"` container in this mode.

| ID      | Level | Requirement                                                                                                                                    | Source                                                                        | Surfaces       | Applicability |
| ------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | -------------- | ------------- |
| REQ-021 | MUST  | Each custom checkbox item must have `role="checkbox"`.                                                                                         | WAI-ARIA 1.2 `checkbox`; WCAG 2.2 SC 4.1.2                                    | ChoicesControl | Current       |
| REQ-022 | MUST  | A selected custom checkbox item must have `aria-checked="true"`, and an unselected one must have `aria-checked="false"`.                       | WAI-ARIA 1.2 `checkbox`; WAI-ARIA 1.2 `aria-checked`; WCAG 2.2 SC 4.1.2       | ChoicesControl | Current       |
| REQ-023 | MUST  | A disabled custom checkbox item must have `aria-disabled="true"`.                                                                              | WAI-ARIA 1.2 `checkbox`; WAI-ARIA 1.2 `aria-disabled`; WCAG 2.2 SC 4.1.2      | ChoicesControl | Current       |
| REQ-024 | MUST  | When the field is readonly, each custom checkbox item must have `aria-readonly="true"`.                                                        | WAI-ARIA 1.2 `checkbox`; WAI-ARIA 1.2 `aria-readonly`                         | ChoicesControl | Current       |
| REQ-046 | MUST  | When the field is readonly, pointer interaction cannot activate a custom checkbox item.                                                        | WAI-ARIA 1.2 `aria-readonly`                                                  | ChoicesControl | Current       |
| REQ-047 | MUST  | When the field is readonly, keyboard interaction cannot activate a custom checkbox item.                                                       | WAI-ARIA 1.2 `aria-readonly`                                                  | ChoicesControl | Current       |
| REQ-052 | MUST  | When a custom checkbox item is enabled and the field is not loading, it must be keyboard focusable.                                            | WAI-ARIA 1.2 `checkbox`; WCAG 2.2 SC 2.1.1                                    | ChoicesControl | Current       |
| REQ-053 | MUST  | Pointer activation of an enabled custom checkbox item calls the consumer's `onClick` when the field is not readonly.                           | WAI-ARIA 1.2 `checkbox`                                                       | ChoicesControl | Current       |
| REQ-054 | MUST  | When an enabled custom checkbox item has keyboard focus and the field is not readonly, `Space` activates it, calling the consumer's `onClick`. | WAI-ARIA 1.2 `checkbox`; WCAG 2.2 SC 2.1.1; APG checkbox keyboard interaction | ChoicesControl | Current       |
| REQ-055 | MUST  | Keyboard interaction cannot activate a custom checkbox item that is disabled or while the field is loading.                                    | WAI-ARIA 1.2 `aria-disabled`; GPRD-008                                        | ChoicesControl | Current       |

### Given Custom Multi-Select Listbox

The hook supplies the role, states, focus, and activation; the consumer updates `isSelected` (PRD-003).

| ID      | Level  | Requirement                                                                                                                                                                           | Source                                                                                       | Surfaces       | Applicability |
| ------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------- | ------------- |
| REQ-013 | MUST   | The listbox must have `aria-multiselectable="true"`.                                                                                                                                  | WAI-ARIA 1.2 `listbox`; WAI-ARIA 1.2 `aria-multiselectable`; WCAG 2.2 SC 4.1.2               | ChoicesControl | Current       |
| REQ-005 | MUST   | When the field is required, the listbox must have `aria-required="true"`.                                                                                                             | WAI-ARIA 1.2 `listbox`; WAI-ARIA 1.2 `aria-required`; WCAG 2.2 SC 4.1.2                      | ChoicesControl | Current       |
| REQ-006 | MUST   | Each option must have `role="option"`, with `aria-selected="true"` when its value is selected and `"false"` otherwise.                                                                | WAI-ARIA 1.2 `option`; WAI-ARIA 1.2 `aria-selected`; WCAG 2.2 SC 4.1.2                       | ChoicesControl | Current       |
| REQ-043 | MUST   | A disabled option must have `aria-disabled="true"`.                                                                                                                                   | WAI-ARIA 1.2 `option`; WAI-ARIA 1.2 `aria-disabled`; WCAG 2.2 SC 4.1.2                       | ChoicesControl | Current       |
| REQ-035 | MUST   | When the field is readonly, the listbox must have `aria-readonly="true"`.                                                                                                             | WAI-ARIA 1.2 `listbox`; WAI-ARIA 1.2 `aria-readonly`                                         | ChoicesControl | Current       |
| REQ-036 | MUST   | The listbox's `aria-labelledby` must reference the field label.                                                                                                                       | WAI-ARIA 1.2 `listbox`; WAI-ARIA 1.2 `aria-labelledby`; WCAG 2.2 SC 1.3.1; WCAG 2.2 SC 4.1.2 | ChoicesControl | Current       |
| REQ-037 | MUST   | When the field has visible errors, the listbox must have `aria-invalid="true"`.                                                                                                       | WAI-ARIA 1.2 `listbox`; WAI-ARIA 1.2 `aria-invalid`; WCAG 2.2 SC 3.3.1; WCAG 2.2 SC 4.1.2    | ChoicesControl | Current       |
| REQ-038 | MUST   | When the field has visible errors, the listbox's `aria-errormessage` must reference the error message.                                                                                | WAI-ARIA 1.2 `listbox`; WAI-ARIA 1.2 `aria-errormessage`; WCAG 2.2 SC 3.3.1                  | ChoicesControl | Current       |
| REQ-041 | MUST   | When the field has no visible errors, the listbox must not have `aria-errormessage`.                                                                                                  | WAI-ARIA 1.2 `aria-errormessage`; WCAG 2.2 SC 4.1.2                                          | ChoicesControl | Current       |
| REQ-048 | MUST   | When the field is readonly, pointer interaction cannot activate a listbox option.                                                                                                     | WAI-ARIA 1.2 `aria-readonly`                                                                 | ChoicesControl | Current       |
| REQ-049 | MUST   | When the field is readonly, keyboard interaction cannot activate a listbox option.                                                                                                    | WAI-ARIA 1.2 `aria-readonly`                                                                 | ChoicesControl | Current       |
| REQ-056 | MUST   | The first selected option, or the first enabled option when none is selected, must be the listbox's only tab stop, with `tabindex="0"`; every other option must have `tabindex="-1"`. | APG listbox keyboard interaction; APG roving `tabindex`; WCAG 2.2 SC 2.1.1                   | ChoicesControl | Current       |
| REQ-057 | MUST   | When an option has focus, `Down Arrow` moves focus to the next option, and does nothing on the last.                                                                                  | APG listbox keyboard interaction; WCAG 2.2 SC 2.1.1                                          | ChoicesControl | Current       |
| REQ-058 | MUST   | When an option has focus, `Up Arrow` moves focus to the previous option, and does nothing on the first.                                                                               | APG listbox keyboard interaction; WCAG 2.2 SC 2.1.1                                          | ChoicesControl | Current       |
| REQ-059 | SHOULD | When an option has focus, `Home` moves focus to the first option and `End` to the last.                                                                                               | APG listbox keyboard interaction (strongly recommended past five options)                    | ChoicesControl | Current       |
| REQ-060 | MUST   | When an option has focus, `Space` toggles its selection, calling the consumer's `onClick`.                                                                                            | APG listbox keyboard interaction (recommended selection model); WCAG 2.2 SC 2.1.1            | ChoicesControl | Current       |
| REQ-061 | MUST   | Arrow keys, `Home`, and `End` skip a natively disabled option, and while the field is loading `Space` toggles nothing.                                                                | HTML Standard disabled form controls; WAI-ARIA 1.2 `aria-disabled`; GPRD-008                 | ChoicesControl | Current       |

## Prospective

Area: alignment with `docs/ARCHITECTURE.md` and `docs/COMPONENTS.md`. Discovered from those docs; no IDs until confirmed.

| Section                           | Level  | Requirement                                                                                                                              | Source                                                       | Surfaces       | Applicability | Changes         |
| --------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------- | ------------- | --------------- |
| Given Custom Multi-Select Listbox | SHOULD | When an option has focus, `Control` + `A` selects every option, and unselects them all when every option is already selected.            | APG listbox keyboard interaction (optional)                  | ChoicesControl | Potential     | New; a later PR |
| Given Custom Multi-Select Listbox | SHOULD | `Shift` + `Down Arrow` and `Shift` + `Up Arrow` move focus to the next or previous option and toggle its selection.                      | APG listbox keyboard interaction (optional)                  | ChoicesControl | Potential     | New; a later PR |
| Given Custom Multi-Select Listbox | SHOULD | `Shift` + `Space` selects the options from the most recently selected one to the focused one.                                            | APG listbox keyboard interaction (optional)                  | ChoicesControl | Potential     | New; a later PR |
| Given Custom Multi-Select Listbox | SHOULD | `Control` + `Shift` + `Home` and `Control` + `Shift` + `End` select from the focused option to the first or last option.                 | APG listbox keyboard interaction (optional)                  | ChoicesControl | Potential     | New; a later PR |
| Given Custom Multi-Select Listbox | SHOULD | When the listbox has `aria-orientation="horizontal"`, `Right Arrow` and `Left Arrow` move focus in place of `Down Arrow` and `Up Arrow`. | APG listbox keyboard interaction                             | ChoicesControl | Potential     | New; a later PR |
| Given Custom Multi-Select Listbox | SHOULD | Typing a character moves focus to the next option whose name starts with it, and typing in quick succession matches the typed string.    | APG listbox keyboard interaction (type-ahead is recommended) | ChoicesControl | Potential     | New; a later PR |

## Product Requirements

| ID      | Requirement                                                                                                                                                                                                                                                                                                   | Surfaces          | Applicability |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------- |
| PRD-001 | Export `ChoicesControl`, `useChoicesControl`, and their public types from the choices-control package entry point.                                                                                                                                                                                            | ChoicesControl    | Current       |
| PRD-002 | Consumers can associate the group or listbox with a field label, description, and error text.                                                                                                                                                                                                                 | ChoicesControl    | Current       |
| PRD-003 | `ChoicesControl` holds no value state: selection renders only from the consumer's `checked` or `isSelected`.                                                                                                                                                                                                  | ChoicesControl    | Current       |
| PRD-004 | Native multiple-choice render props must be available during server rendering.                                                                                                                                                                                                                                | ChoicesControl    | Current       |
| PRD-005 | Consumers can define group-level selection rules and report their errors through field validation. Consumers own whether those errors block form submission.                                                                                                                                                  | ChoicesControl    | Current       |
| PRD-006 | Native checkbox composition does not accept HTML `readonly` as an item option.                                                                                                                                                                                                                                | ChoicesControl    | Current       |
| PRD-008 | When the field is required, custom checkbox items must not have `aria-required`, so assistive technologies do not announce every item as required.                                                                                                                                                            | ChoicesControl    | Current       |
| PRD-009 | When a consumer passes `readOnly` to `ChoicesControl` or a native checkbox option, `ChoicesControl` should strip it from the rendered props and, in development, warn that HTML `readonly` does not apply to these controls and point to `FieldRoot`'s `isReadOnly`.                                          | ChoicesControl    | Current       |
| PRD-010 | `ChoicesControl` passes `useChoicesControl`'s result to its children, so the hook meets every `ChoicesControl` requirement.                                                                                                                                                                                   | useChoicesControl | Current       |
| PRD-011 | When the field is loading, `ChoicesControl` must not call consumer pointer activation handlers, or consumer key handlers for Enter and Space, passed to a custom root or item; the same holds for a disabled item (GPRD-008).                                                                                 | ChoicesControl    | Current       |
| PRD-012 | When a native checkbox fires `change`, `blur`, or `invalid` and `FieldRoot` has no `activeErrors`, the field's active errors must follow that checkbox's `ValidityState`.                                                                                                                                     | ChoicesControl    | Current       |
| PRD-013 | When a consumer reports a validation error through a validity handler's second argument and `FieldRoot` has no `activeErrors`, the field must treat it as an active error; once the field's `errorPolicy` makes it visible, a `role="group"` container meets REQ-017 and a listbox meets REQ-037 and REQ-038. | ChoicesControl    | Current       |
| PRD-014 | Each native checkbox must have the field's `name` by default, and must use a consumer-provided `name` for that checkbox when one is given.                                                                                                                                                                    | ChoicesControl    | Current       |
| PRD-015 | Checkboxes and custom items take a `disabled` option, the platform name, and write it as the `disabled` attribute on a native checkbox, or as `aria-disabled="true"` when `disabledBehavior` is `focusable` or on a custom checkbox item or listbox option, which never has a `disabled` attribute.           | ChoicesControl    | Current       |
| PRD-016 | `useChoicesControl` takes `disabledBehavior: 'native' \| 'focusable'`, defaulting to `native`; it applies to a disabled native checkbox, custom checkbox item, or listbox option, and to every one while the field is loading (GPRD-008, GPRD-011).                                                           | ChoicesControl    | Current       |
| PRD-017 | When `disabledBehavior` is `focusable`, a disabled or loading checkbox has no `disabled` attribute, so it stays in the tab order.                                                                                                                                                                             | ChoicesControl    | Current       |
| PRD-018 | When `disabledBehavior` is `focusable`, a disabled or loading checkbox does not call the consumer's `onClick` or `onChange`, as a disabled checkbox receives no `click` (GPRD-008).                                                                                                                           | ChoicesControl    | Current       |
| PRD-019 | When `disabledBehavior` is `focusable`, a disabled or loading checkbox stays out of its form's submitted data, as a disabled checkbox does, by having no `name`.                                                                                                                                              | ChoicesControl    | Current       |
| PRD-020 | When `disabledBehavior` is `focusable`, a disabled or loading checkbox stays out of constraint validation, as a disabled checkbox does, by having no `required` attribute, even when the consumer passes one.                                                                                                 | ChoicesControl    | Current       |
| PRD-021 | When a custom checkbox item is disabled or the field is loading and `disabledBehavior` is `native`, the item's default `tabIndex` is `-1`, as a disabled native checkbox leaves the tab order; with `focusable`, it stays `0`.                                                                                | ChoicesControl    | Current       |
| PRD-022 | A consumer's `tabIndex` on a custom checkbox item wins over the hook's default.                                                                                                                                                                                                                               | ChoicesControl    | Current       |
| PRD-023 | A custom checkbox item activates on `Space` only, as a native checkbox does; `Enter` does not activate it.                                                                                                                                                                                                    | ChoicesControl    | Current       |
| PRD-024 | Keyboard activation of a custom checkbox item runs the consumer's key handler first, and does not activate when that handler prevents default (GPRD-009, GPRD-010).                                                                                                                                           | ChoicesControl    | Current       |
| PRD-025 | When a custom checkbox item has keyboard focus, pressing `Space` does not scroll the page, whether or not it is disabled, loading, or readonly.                                                                                                                                                               | ChoicesControl    | Current       |
| PRD-026 | Moving focus between options leaves the selection unchanged, as in the APG's recommended model, which needs no modifier keys.                                                                                                                                                                                 | ChoicesControl    | Current       |
| PRD-027 | An option toggles on `Space` only; `Enter` does not toggle it.                                                                                                                                                                                                                                                | ChoicesControl    | Current       |
| PRD-028 | When `disabledBehavior` is `focusable`, arrow keys, `Home`, and `End` reach a disabled or loading option, and `Space` does not toggle it.                                                                                                                                                                     | ChoicesControl    | Current       |
| PRD-029 | When the field is readonly, arrow keys, `Home`, and `End` move focus between options.                                                                                                                                                                                                                         | ChoicesControl    | Current       |
| PRD-030 | Keyboard movement and `Space` on an option run the consumer's key handler first, and do nothing when that handler prevents default (GPRD-009, GPRD-010).                                                                                                                                                      | ChoicesControl    | Current       |
| PRD-031 | When an option has keyboard focus, `Space`, the arrow keys, `Home`, and `End` do not scroll the page.                                                                                                                                                                                                         | ChoicesControl    | Current       |
| PRD-032 | The roving `tabindex` on listbox options adds no React state, and a render writes `tabindex` only to the options whose tab stop changed.                                                                                                                                                                      | ChoicesControl    | Current       |
| PRD-033 | Every item takes its CSS `appearance` from `--ara-choices-control-item-appearance`, which defaults to `auto`, so the browser draws a native checkbox until a consumer sets `none`.                                                                                                                            | ChoicesControl    | Current       |
| PRD-034 | A native checkbox's `accent-color` comes from `--ara-choices-control-item-bg--checked`, so its checked fill follows the checked token while the browser draws it.                                                                                                                                             | ChoicesControl    | Current       |
| PRD-035 | Each item has an empty `data-focus-visible` attribute while it has keyboard focus, as a styling hook paired with `:focus-visible`.                                                                                                                                                                            | ChoicesControl    | Potential     |

[^unsupported-attribute]: WAI-ARIA 1.2 does not list this attribute as supported on `group`. We have not found an author-level MUST NOT for unsupported attributes in WAI-ARIA 1.2 or ARIA in HTML, so the spec's own strength is unclear. The MUST follows axe-core: version 4.11 does not allow `aria-required` or `aria-readonly` on `group`, and its `aria-allowed-attr` rule reports them as violations.

## Global Requirements

How the root [`requirements.md`](../../requirements.md) applies to this package.

| ID       | Surfaces            | Applicability |
| -------- | ------------------- | ------------- |
| GPRD-003 | `useChoicesControl` | Current       |
| GPRD-004 | `useChoicesControl` | Current       |
| GPRD-005 | `ChoicesControl`    | Current       |
| GPRD-008 | `ChoicesControl`    | Current       |
| GPRD-009 | `ChoicesControl`    | Current       |
| GPRD-010 | `ChoicesControl`    | Current       |
| GPRD-011 | `ChoicesControl`    | Current       |

## Normative Sources

- HTML Standard: [Checkbox state](<https://html.spec.whatwg.org/multipage/input.html#checkbox-state-(type=checkbox)>)
- HTML Standard: [`fieldset` element](https://html.spec.whatwg.org/#the-fieldset-element)
- HTML Standard: [`input` element](https://html.spec.whatwg.org/#the-input-element)
- HTML Standard: [Form control infrastructure](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html)
- HTML Standard: [Constraint validation](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#constraints)
- HTML Standard: [Disabled form controls](https://html.spec.whatwg.org/#enabling-and-disabling-form-controls:-the-disabled-attribute)
- WAI-ARIA 1.2: [`group` role](https://www.w3.org/TR/wai-aria-1.2/#group)
- WAI-ARIA 1.2: [`checkbox` role](https://www.w3.org/TR/wai-aria-1.2/#checkbox)
- WAI-ARIA 1.2: [`listbox` role](https://www.w3.org/TR/wai-aria-1.2/#listbox)
- WAI-ARIA 1.2: [`option` role](https://www.w3.org/TR/wai-aria-1.2/#option)
- WAI-ARIA 1.2: [`aria-busy`](https://www.w3.org/TR/wai-aria-1.2/#aria-busy)
- WAI-ARIA 1.2: [`aria-checked`](https://www.w3.org/TR/wai-aria-1.2/#aria-checked)
- WAI-ARIA 1.2: [`aria-describedby`](https://www.w3.org/TR/wai-aria-1.2/#aria-describedby)
- WAI-ARIA 1.2: [`aria-disabled`](https://www.w3.org/TR/wai-aria-1.2/#aria-disabled)
- WAI-ARIA 1.2: [`aria-errormessage`](https://www.w3.org/TR/wai-aria-1.2/#aria-errormessage)
- WAI-ARIA 1.2: [`aria-invalid`](https://www.w3.org/TR/wai-aria-1.2/#aria-invalid)
- WAI-ARIA 1.2: [`aria-labelledby`](https://www.w3.org/TR/wai-aria-1.2/#aria-labelledby)
- WAI-ARIA 1.2: [`aria-multiselectable`](https://www.w3.org/TR/wai-aria-1.2/#aria-multiselectable)
- WAI-ARIA 1.2: [`aria-readonly`](https://www.w3.org/TR/wai-aria-1.2/#aria-readonly)
- WAI-ARIA 1.2: [`aria-required`](https://www.w3.org/TR/wai-aria-1.2/#aria-required)
- WAI-ARIA 1.2: [`aria-selected`](https://www.w3.org/TR/wai-aria-1.2/#aria-selected)
- ARIA in HTML: [`input type=checkbox`](https://www.w3.org/TR/html-aria/#el-input-checkbox)
- WCAG 2.2 SC 1.3.1: [Info and Relationships](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html)
- WCAG 2.2 SC 2.1.1: [Keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html)
- WCAG 2.2 SC 2.1.2: [No Keyboard Trap](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html)
- WCAG 2.2 SC 2.4.7: [Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
- WCAG 2.2 SC 3.3.1: [Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html)
- WCAG 2.2 SC 3.3.2: [Labels or Instructions](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions.html)
- WCAG 2.2 SC 4.1.2: [Name, Role, Value](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html)
- APG: [Checkbox keyboard interaction](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/#keyboard_interaction)
- APG: [Listbox keyboard interaction](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/#keyboard_interaction)
- APG: [Managing Focus Within Components Using a Roving tabindex](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_roving_tabindex)
- Selectors Level 4: [`:focus-visible`](https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo)
