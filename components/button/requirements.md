# Button Requirements

## Scope

### Surfaces

- `Button`
- `useButton`

### Current scope

- Native button output
- Non-native button-like roots
- Root substitution through `as`
- Disabled state
- Toggle button state
- Loading state semantics for native and custom roots
- Focus-visible behaviour
- HTML form-associated behaviour

### Potential scope

- Native anchor-specific navigation behaviour
- Icon slots
- Progress or pending announcement patterns beyond `aria-busy`
- Command and popover button features

## Accessibility Requirements

### Given Native Button Element

| ID      | Level  | Requirement                                                                                                                                                                                  | Source                                                                              | Surfaces | Applicability |
| ------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------- | ------------- |
| REQ-001 | MUST   | When the button uses the default variant, render a native `<button>` element.                                                                                                                | HTML Standard `button` element; WCAG 2.2 SC 4.1.2                                   | Button   | Current       |
| REQ-002 | MUST   | Expose button semantics with a programmatically determinable button role and accessible name.                                                                                                | WAI-ARIA 1.2 `button`; WCAG 2.2 SC 4.1.2                                            | Button   | Current       |
| REQ-003 | MUST   | When the button uses the HTML `disabled` attribute, prevent user activation.                                                                                                                 | HTML Standard `button` activation behaviour                                         | Button   | Current       |
| REQ-004 | MUST   | When the button is disabled, expose disabled semantics with HTML `disabled`, `aria-disabled`, or both as appropriate to the rendered variant.                                                | HTML Standard `disabled` attribute; WAI-ARIA 1.2 `aria-disabled`; WCAG 2.2 SC 4.1.2 | Button   | Current       |
| REQ-005 | MUST   | When the button is a toggle button, set `aria-pressed` to `true`, `false`, or `mixed` as appropriate.                                                                                        | WAI-ARIA 1.2 `button`; WAI-ARIA 1.2 `aria-pressed`; WCAG 2.2 SC 4.1.2               | Button   | Current       |
| REQ-006 | MUST   | When the button is not a toggle button, do not set `aria-pressed`.                                                                                                                           | WAI-ARIA 1.2 `button`; WAI-ARIA 1.2 `aria-pressed`                                  | Button   | Current       |
| REQ-007 | SHOULD | When the button uses `aria-disabled`, also change its appearance to indicate the disabled state.                                                                                             | WAI-ARIA 1.2 `aria-disabled`                                                        | Button   | Current       |
| REQ-008 | MUST   | When the button exposes a supported state such as pressed, disabled, busy, or expanded, expose that state programmatically.                                                                  | WCAG 2.2 SC 4.1.2                                                                   | Button   | Current       |
| REQ-010 | SHOULD | When the button is a native `<button>`, do not set a redundant explicit `role="button"`.                                                                                                     | ARIA in HTML `button`                                                               | Button   | Current       |
| REQ-011 | MUST   | When the button renders with `type="submit"`, allow normal HTML form submission behaviour.                                                                                                   | HTML Standard `button` element                                                      | Button   | Current       |
| REQ-012 | MUST   | When the button renders with `type="reset"`, allow normal HTML form reset behaviour.                                                                                                         | HTML Standard `button` element                                                      | Button   | Current       |
| REQ-013 | MUST   | When the button omits `type` or uses an invalid `type`, use the HTML button missing-value and invalid-value default.                                                                         | HTML Standard `button` element                                                      | Button   | Current       |
| REQ-014 | MUST   | When the button uses HTML form submission attributes, only use attributes valid for submit buttons, including `formaction`, `formenctype`, `formmethod`, `formnovalidate`, and `formtarget`. | HTML Standard `button` element                                                      | Button   | Current       |
| REQ-015 | SHOULD | When the button uses HTML form association, support the `form`, `name`, and `value` attributes according to the HTML button element rules.                                                   | HTML Standard `button` element                                                      | Button   | Current       |
| REQ-016 | SHOULD | When the button supports command or popover behaviour, support the relevant HTML button attributes such as `command`, `commandfor`, `popovertarget`, and `popovertargetaction`.              | HTML Standard `button` element                                                      | Button   | Potential     |
| REQ-017 | MUST   | When the enabled button is activated through pointer or click interaction, dispatch normal button activation behaviour.                                                                      | HTML Standard `button` activation behaviour                                         | Button   | Current       |
| REQ-018 | MUST   | When the enabled button is focused and activated with the keyboard, dispatch normal button activation behaviour for the supported keyboard interaction paths.                                | HTML Standard `button` activation behaviour; WAI-ARIA 1.2 `button`                  | Button   | Current       |
| REQ-019 | MUST   | When the button is disabled through the rendered variant, do not activate through pointer or click interaction.                                                                              | HTML Standard `button` activation behaviour; WAI-ARIA 1.2 `aria-disabled`           | Button   | Current       |
| REQ-020 | MUST   | When the button is disabled through the rendered variant, do not activate through keyboard interaction.                                                                                      | HTML Standard `button` activation behaviour; WAI-ARIA 1.2 `aria-disabled`           | Button   | Current       |

### Given Non-Native Element

| ID      | Level  | Requirement                                                                                                                                                                                                             | Source                                                           | Surfaces | Applicability |
| ------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------- | ------------- |
| REQ-023 | MUST   | When the button renders a non-native element, expose button semantics with a programmatically determinable `button` role and accessible name.                                                                           | WAI-ARIA 1.2 `button`; WCAG 2.2 SC 4.1.2                         | Button   | Current       |
| REQ-024 | MUST   | When the button renders a non-native element that is enabled, make it keyboard focusable.                                                                                                                               | WAI-ARIA 1.2 `button`; WCAG 2.2 SC 2.1.1; WCAG 2.2 SC 4.1.2      | Button   | Current       |
| REQ-025 | MUST   | When the enabled non-native button has keyboard focus, support activation with `Enter` and `Space`.                                                                                                                     | WAI-ARIA 1.2 `button`; WCAG 2.2 SC 2.1.1                         | Button   | Current       |
| REQ-026 | MUST   | When the disabled non-native button remains rendered, expose disabled semantics with `aria-disabled="true"` and do not activate it through pointer, click, or keyboard interaction.                                     | WAI-ARIA 1.2 `aria-disabled`; WCAG 2.2 SC 4.1.2                  | Button   | Current       |
| REQ-027 | MUST   | When the button renders a non-native element, do not use the HTML `disabled` attribute to convey the disabled state.                                                                                                    | HTML Standard `disabled` attribute; WAI-ARIA 1.2 `aria-disabled` | Button   | Current       |
| REQ-028 | SHOULD | When the button renders a non-native element, do not expose native `<button>`-only attributes on that element, including `type`, `form`, `formaction`, `formenctype`, `formmethod`, `formnovalidate`, and `formtarget`. | HTML Standard `button` element; WCAG 2.2 SC 4.1.2                | Button   | Current       |

### Keyboard focus

| ID      | Level  | Requirement                                                                                                                                                           | Source                                                | Surfaces | Applicability |
| ------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------- | ------------- |
| REQ-021 | MUST   | When the button receives keyboard focus in a focus-visible interaction mode, expose a visible focus indicator state that authors can style separately from raw focus. | WCAG 2.2 SC 2.4.7; Selectors Level 4 `:focus-visible` | Button   | Current       |
| REQ-022 | SHOULD | When the button receives pointer focus, do not expose the focus-visible indicator state unless the browser or author explicitly does so.                              | Selectors Level 4 `:focus-visible`                    | Button   | Current       |
| REQ-029 | MUST   | When the button is disabled but remains focusable, do not prevent non-activation keys such as `Tab`, so keyboard focus can leave it.                                  | WCAG 2.2 SC 2.1.2                                     | Button   | Current       |

## Product Requirements

| ID      | Requirement                                                                                                                                                                                                                                                                                                            | Surfaces  | Applicability |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | ------------- |
| PRD-001 | Support a loading API that exposes busy semantics without requiring consumers to wire the ARIA state manually.                                                                                                                                                                                                         | Button    | Current       |
| PRD-002 | Support a focusable disabled mode for cases such as tooltip-triggered disabled explanations.                                                                                                                                                                                                                           | Button    | Current       |
| PRD-003 | Keep native `<button>` as the default rendered element.                                                                                                                                                                                                                                                                | Button    | Current       |
| PRD-004 | Expose focus-visible state through a `data-focus-visible` hook that aligns with the shared focus-modality primitive.                                                                                                                                                                                                   | Button    | Current       |
| PRD-005 | A consumer-provided `aria-busy` takes precedence over the busy state the button derives from `isLoading`.                                                                                                                                                                                                              | Button    | Current       |
| PRD-006 | When `disabledBehavior` is `focusable`, a disabled or loading native button with `type="submit"` or `type="reset"` does not submit or reset its form when clicked, and a submit button does not take part in implicit submission, as a disabled button does not.                                                       | Button    | Current       |
| PRD-007 | `Button` renders the `buttonProps` returned by `useButton` for the same options on its supplied or default root.                                                                                                                                                                                                       | useButton | Current       |
| PRD-008 | Export `Button`, `useButton`, and their public types from the button package entry point.                                                                                                                                                                                                                              | Button    | Current       |
| PRD-009 | `useButton` accepts the same optional `as` as `Button`. Select native mode for `button` and custom mode for other intrinsic roots. Require an explicit `mode` for React component roots. Without `as`, accept a mode or default to native. Preserve adapter-specific props in `buttonProps`, and omit `as` and `mode`. | useButton | Current       |

## Global Requirements

How the root [`requirements.md`](../../requirements.md) applies to this package.

| ID       | Surfaces    | Applicability |
| -------- | ----------- | ------------- |
| GPRD-001 | `Button`    | Current       |
| GPRD-002 | `Button`    | Current       |
| GPRD-003 | `useButton` | Current       |
| GPRD-004 | `useButton` | Current       |
| GPRD-005 | `Button`    | Current       |
| GPRD-006 | `Button`    | Current       |
| GPRD-008 | `Button`    | Current       |
| GPRD-009 | `Button`    | Current       |
| GPRD-010 | `Button`    | Current       |
| GPRD-011 | `Button`    | Current       |

## Consumer Responsibilities

Requirements the component cannot meet or check on its own. Consumers must meet them.

| Requirement                                                                                                                                                                                                                                                                                                                                         | Source                                                                                                                                                           | Reason                                                                                                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Do not include interactive descendants or descendants with a `tabindex` attribute inside the button content model.                                                                                                                                                                                                                                  | HTML Standard `button` element                                                                                                                                   | The consumer supplies the button's children. Detecting interactive descendants needs a DOM query after every render, and still misses content that changes later. |
| In a React root, declare the `mode` that matches the rendered DOM element. Forward composed props, handlers, and ref to that element, and filter component-only and invalid DOM props. Honour the handlers Button suppresses instead of falling back to the adapter's own, and honour the composed handler's cancellation before acting on a click. | [Architecture](../../docs/ARCHITECTURE.md#composition) requires root substitution to preserve owned semantics. GPRD-008 requires loading to suppress activation. | The adapter controls its rendered markup and any action it performs.                                                                                              |

## Prospective

These rows are agreed and await implementation and tests. A replacement keeps the ID it replaces when promoted. A new row then takes the next free ID. Until then, the current rows above hold.

| Replaces | Level | Requirement                                                                                                                            | Source                                                                                                                                                                                                                                  | Surfaces |
| -------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| REQ-021  | MUST  | Show a visible keyboard focus indicator on a native or custom root that has keyboard focus, including while it is disabled or loading. | [WCAG SC 2.4.7](https://www.w3.org/TR/WCAG22/#focus-visible) requires a mode with a visible keyboard focus indicator.                                                                                                                   | Button   |
| REQ-029  | MUST  | Tab and Shift+Tab move focus away from a focused native or custom root, including while it is disabled or loading.                     | [WCAG SC 2.1.2](https://www.w3.org/TR/WCAG22/#no-keyboard-trap) requires a keyboard exit. [HTML sequential navigation](https://html.spec.whatwg.org/multipage/interaction.html#sequential-focus-navigation) informs the choice of keys. | Button   |

REQ-022 is to be retired, not replaced. [Selectors `:focus-visible`](https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo) describes browser heuristics, and the replacements for PRD-004 and the focus style rows cover Button's part.

REQ-028 is to be retired, not replaced. The new product row below that fixes the seven props custom intrinsic roots exclude covers Button's part. On promotion, move REQ-028's test citations to that row and cover both surfaces.

| Replaces | Requirement                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Surfaces          |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| PRD-001  | Default `aria-busy` to `true` while a native or custom root is loading. Omit it while idle unless supplied by the consumer.                                                                                                                                                                                                                                                                                                                                                                                          | Button            |
| PRD-004  | Expose empty `data-focus-visible` on native and custom roots whenever the shared focus-modality primitive reports keyboard focus visibility, independently of which root has focus.                                                                                                                                                                                                                                                                                                                                  | Button            |
| PRD-005  | Preserve a consumer-supplied `aria-busy` value on native and custom roots in either state. The supplied value leaves loading activation suppression unchanged.                                                                                                                                                                                                                                                                                                                                                       | Button            |
| PRD-007  | For the same options, `Button` renders on its supplied or default root the `buttonProps` that `useButton` returns, so the hook meets every `Button` requirement.                                                                                                                                                                                                                                                                                                                                                     | useButton         |
| PRD-008  | Export `Button`, `useButton`, `ButtonBaseProps`, `ButtonDisabledBehavior`, `ButtonMode`, `ButtonProps`, `CustomButtonRootProps`, `NativeButtonRootProps`, `UseButtonOptions`, and `UseButtonResult` from the package entry point.                                                                                                                                                                                                                                                                                    | Button, useButton |
| PRD-009  | `useButton` takes `UseButtonOptions` with the same optional `as` as `Button`, and returns `buttonProps` without `as` or `mode`.                                                                                                                                                                                                                                                                                                                                                                                      | useButton         |
| New      | Default to `as="button"`. Infer `native` for `button` and `custom` for other intrinsic roots. Accept `mode` only for React component roots, require it in their types, and treat a React root without one as `native` at runtime.                                                                                                                                                                                                                                                                                    | Button, useButton |
| New      | Apply default focus styles to a native or custom root only while it has focus and matches [`:focus-visible`](https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo) or has `data-focus-visible`. Apply the background, detail, foreground, and shadow focus tokens, and outline colour, offset, style, and width through the focus tokens. Use a solid outline when the style token is unset. Keep the outline in pressed, disabled, and loading states, whose colour and shadow tokens keep precedence.       | Button            |
| New      | Map the focus outline style component token to the control theme token for the same property and state.                                                                                                                                                                                                                                                                                                                                                                                                              | Button            |
| New      | Custom intrinsic roots take global attributes and common React root props. Their input types exclude `type`, `form`, `formAction`, `formEncType`, `formMethod`, `formNoValidate`, and `formTarget`. The prop bag for those roots drops those attributes at runtime.                                                                                                                                                                                                                                                  | Button, useButton |
| New      | Pass composed `buttonProps` for the declared mode to a React root, and retain its declared props, including those named in the intrinsic root filter, except where Button owns the semantics.                                                                                                                                                                                                                                                                                                                        | Button, useButton |
| New      | Expose empty `data-loading` only while a native or custom root is loading.                                                                                                                                                                                                                                                                                                                                                                                                                                           | Button            |
| New      | While loading, expose [`aria-disabled="true"`](https://www.w3.org/TR/wai-aria-1.2/#aria-disabled) on custom roots and on native roots with `disabledBehavior: "focusable"`. A native root with HTML `disabled` omits `aria-disabled`, including a supplied `false`, following [ARIA in HTML §4.2](https://www.w3.org/TR/html-aria/#requirements-for-use-of-aria-attributes-to-replace-equivalent-html-attributes).                                                                                                   | Button            |
| New      | While a native root is loading, set HTML `disabled` with `disabledBehavior: "native"`. The browser moves focus when the root ceases to be [focusable](https://html.spec.whatwg.org/multipage/interaction.html#focusable-area) at a [rendering update](https://html.spec.whatwg.org/multipage/webappapis.html#update-the-rendering), and Button does not restore it when loading ends. With `"focusable"`, omit `disabled`, preserve an authored non-negative `tabIndex`, and use `0` for an authored negative value. | Button            |
| New      | A loading custom root defaults to `tabIndex={-1}` with `disabledBehavior: "native"` and `tabIndex={0}` with `"focusable"`. Under `native`, preserve an authored `tabIndex`, and a focused root keeps focus. Under `"focusable"`, preserve an authored non-negative value and use `0` for a negative one.                                                                                                                                                                                                             | Button            |
| New      | If a native or custom root is focused when it starts or finishes loading with `disabledBehavior: "focusable"`, focus stays on that root throughout the transition.                                                                                                                                                                                                                                                                                                                                                   | Button            |
| New      | While loading, custom roots and native roots with `disabledBehavior: "focusable"` cancel primary click, including a direct [`click()`](https://html.spec.whatwg.org/multipage/interaction.html#dom-click), without calling the consumer's `onClick`.                                                                                                                                                                                                                                                                 | Button            |
| New      | While loading, skip the consumer's `onPointerDown`, `onMouseDown`, and `onTouchStart`, and a cooperating React root's fallbacks for them, without cancelling the events' focus defaults.                                                                                                                                                                                                                                                                                                                             | Button            |
| New      | While loading, custom roots and native roots with `disabledBehavior: "focusable"` cancel Enter and Space on keydown and keyup when delivered, skip the consumer's handlers and a React root's fallbacks for them, and emit no click. Other keys pass through. HTML `disabled` handles native disabled activation.                                                                                                                                                                                                    | Button            |

Open question:

- Extending loading-specific click cancellation and adapter-handler suppression to disabled, idle roots needs a separate scope decision.

Follow-ups on current rows:

- REQ-001's default element is library policy that PRD-003 already covers.
- REQ-008 is broader than the user-settable-state clause of [WCAG SC 4.1.2](https://www.w3.org/TR/WCAG22/#name-role-value).
- REQ-025's exact key pair is adopted [APG Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/#keyboard_interaction) policy.

On promotion, tests need to:

- Assert visible outline style and width with two roots mounted, including focusable loading and disabled states.
- Press Tab and Shift+Tab from focused native and custom roots.
- Compare a React root without `mode` with explicit native mode at runtime, and reject mode-only hook calls in type tests.
- Keep a declared adapter prop such as `formAction` on both surfaces.
- Check the exported types at compile time.
- Assert loading event cancellation, adapter action counts, and consumer call counts.
- Check idle and loading ARIA values through a transition.

The GPRD-005 custom root case passes `tabIndex={0}`, its default, so it would not catch a dropped value. Use a different value.

## Normative Sources

- HTML Standard — [Button element](https://html.spec.whatwg.org/multipage/form-elements.html#the-button-element), [tabindex](https://html.spec.whatwg.org/#the-tabindex-attribute), [focusable areas](https://html.spec.whatwg.org/multipage/interaction.html#focusable-area), [sequential focus navigation](https://html.spec.whatwg.org/multipage/interaction.html#sequential-focus-navigation), [`click()`](https://html.spec.whatwg.org/multipage/interaction.html#dom-click), and [update the rendering](https://html.spec.whatwg.org/multipage/webappapis.html#update-the-rendering).
- ARIA in HTML — [Button element](https://www.w3.org/TR/html-aria/#el-button) and [ARIA attributes that replace HTML attributes](https://www.w3.org/TR/html-aria/#requirements-for-use-of-aria-attributes-to-replace-equivalent-html-attributes).
- WAI-ARIA 1.2 — [Button role](https://www.w3.org/TR/wai-aria-1.2/#button), [aria-busy](https://www.w3.org/TR/wai-aria-1.2/#aria-busy), [aria-disabled](https://www.w3.org/TR/wai-aria-1.2/#aria-disabled), and [aria-pressed](https://www.w3.org/TR/wai-aria-1.2/#aria-pressed).
- WCAG 2.2 — [Keyboard, 2.1.1](https://www.w3.org/TR/WCAG22/#keyboard), [No Keyboard Trap, 2.1.2](https://www.w3.org/TR/WCAG22/#no-keyboard-trap), [Focus Visible, 2.4.7](https://www.w3.org/TR/WCAG22/#focus-visible), and [Name, Role, Value, 4.1.2](https://www.w3.org/TR/WCAG22/#name-role-value).
- Selectors Level 4 — [Focus-visible pseudo-class](https://www.w3.org/TR/selectors-4/#the-focus-visible-pseudo).

### Policy guidance

- The [APG Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/#keyboard_interaction) informs keyboard activation policy.
