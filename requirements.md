# Shared Requirements

This document defines cross-cutting requirements that apply to all packages under:

- `components/`
- `lib/`

Package-local requirements remain in each package’s own `requirements.md`.

## Scope

These requirements cover shared accessibility, product, and non-functional expectations that should hold across components and libs, especially where behaviour is implemented through common infrastructure or repeated patterns.

## Global Accessibility Requirements

Rules that a specification sets for every component they apply to.

| ID       | Level | Requirement                                                                                                   | Source                                                                                                                                                          | Applicability |
| -------- | ----- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| GREQ-001 | MUST  | Given valid consumer props, components MUST render only attributes that HTML permits on their intrinsic root. | [HTML elements](https://html.spec.whatwg.org/#semantics-2)                                                                                                      | Current       |
| GREQ-002 | MUST  | A disabled control MUST expose its disabled state with HTML `disabled` or `aria-disabled="true"`.             | [ARIA in HTML `disabled`](https://www.w3.org/TR/html-aria/#att-disabled); [WAI-ARIA `aria-disabled`](https://www.w3.org/TR/wai-aria-1.2/#aria-disabled)         | Current       |
| GREQ-003 | MUST  | A disabled control MUST NOT activate through pointer or keyboard interaction.                                 | [HTML disabled form controls](https://html.spec.whatwg.org/#concept-fe-disabled); [WAI-ARIA `aria-disabled`](https://www.w3.org/TR/wai-aria-1.2/#aria-disabled) | Current       |

## Global Product Requirements

| ID       | Level | Requirement                                                                                                                                                                                                                                                                          | Source         | Applicability |
| -------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- | ------------- |
| GPRD-001 | MUST  | Components that support root substitution MUST expose the substitution prop as `as`.                                                                                                                                                                                                 | Library policy | Current       |
| GPRD-002 | MUST  | A component `as` prop MUST accept either an intrinsic element name string or a React component value.                                                                                                                                                                                | Library policy | Current       |
| GPRD-003 | MUST  | Hooks that shape semantics differently for native and non-native roots MUST expose a `mode` option, a string union naming each supported root, and MUST default it to the native root when the hook has exactly one.                                                                 | Library policy | Current       |
| GPRD-004 | MUST  | Component hooks MUST return named prop bags so components keep root selection separate from prop composition.                                                                                                                                                                        | Library policy | Current       |
| GPRD-005 | MUST  | Component hooks MUST compose root props, expose default CSS module class names, preserve consumer `className` values, and pass through common React and HTML root props including `id`, `lang`, `style`, `title`, `dir`, `tabIndex`, `data-*`, event handlers, and `ref`.            | Library policy | Current       |
| GPRD-006 | MUST  | Component-owned accessibility semantics, relationship ids, and relationship attributes MUST not be consumer-overridable through generic props when overriding them would break the component's documented accessible name, description, error, state, or role contract.              | Library policy | Current       |
| GPRD-007 | MUST  | Component packages that export provider primitives for advanced composition MUST document and test that the provider preserves the same component-owned accessibility wiring as the default root component.                                                                          | Library policy | Current       |
| GPRD-008 | MUST  | When a component exposes a loading state, loading MUST set `aria-busy="true"` by default and MUST leave activation, focus, and the disabled state unchanged.                                                                                                                         | Library policy | Current       |
| GPRD-009 | MUST  | Component hooks that compose consumer event handlers with library event handlers MUST call the consumer handler first unless documented platform semantics require suppression.                                                                                                      | Library policy | Current       |
| GPRD-010 | MUST  | Optional library synthetic behaviour MUST NOT run when the consumer handler prevents default; library-owned state bookkeeping MAY still run after consumer handlers when required to preserve the documented component contract.                                                     | Library policy | Current       |
| GPRD-011 | MUST  | Components whose interactive root can be disabled MUST take `disabledBehavior: 'native' \| 'focusable'`, defaulting to `native`; `focusable` MUST keep a disabled root in the tab order unless an authored `tabIndex` removes it, so a consumer can attach a tooltip explaining why. | Library policy | Current       |
| GPRD-012 | MUST  | When states overlap, each state MUST keep the hook it has on its own. Loading styles MUST win over any other state's, then disabled, readonly, and invalid styles, in that order.                                                                                                    | Library policy | Current       |

## Non-Functional Requirements

| ID      | Level | Requirement                                                                                                                                                                                              | Source         | Applicability |
| ------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------- |
| NFR-001 | MUST  | Shared global behaviour that is coordinated through document-level or window-level event listeners MUST attach at most one listener set per runtime instance when one shared listener set is sufficient. | Library policy | Current       |
| NFR-002 | MUST  | Shared selector-based state consumption MUST avoid unnecessary re-renders when a state update does not change the selected value observed by the current consumer.                                       | Library policy | Current       |

## Notes

- These requirements are intended to be testable.
- Package-level specs may reference these IDs when validating shared behaviour.
- Additional package-specific performance, accessibility, or API requirements should remain in the relevant package `requirements.md`.
