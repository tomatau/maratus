# Roving Focus Requirements

## Scope

### Surfaces

- `useRovingFocus`
- `RADIO_NAVIGATION`
- `LISTBOX_NAVIGATION`

### Current scope

- A roving `tabindex` over a composite widget's radio or option items.
- Moving focus with each widget's navigation keys, and selecting the item it reaches when asked.

### Potential scope

- Horizontal listbox navigation through `aria-orientation`.
- Type-ahead.

## Product Requirements

| ID      | Requirement                                                                                                                                                                                                          | Surfaces           | Applicability |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------------- |
| PRD-001 | Export `useRovingFocus`, `RADIO_NAVIGATION`, `LISTBOX_NAVIGATION`, and the `Navigation` and `RovingFocus` types from the package entry point.                                                                        |                    | Current       |
| PRD-002 | After render, `useRovingFocus` sets `tabindex="0"` on the first selected navigable item in its container, or on the first navigable item when none is selected, and `tabindex="-1"` on the item that held it before. | useRovingFocus     | Current       |
| PRD-003 | An item with `aria-disabled="true"` is not navigable when `disabledBehavior` is `native`, and is navigable when it is `focusable`.                                                                                   | useRovingFocus     | Current       |
| PRD-004 | On a key its navigation table maps, `moveFocus` prevents the key's default and moves focus to the navigable item the table picks; other keys pass through.                                                           | useRovingFocus     | Current       |
| PRD-005 | With `selectsOnMove`, `moveFocus` clicks the item it reaches, unless that item has `aria-disabled="true"`.                                                                                                           | useRovingFocus     | Current       |
| PRD-006 | `RADIO_NAVIGATION` moves to the next item on `Down Arrow` and `Right Arrow` and the previous on `Up Arrow` and `Left Arrow`, wrapping at both ends.                                                                  | RADIO_NAVIGATION   | Current       |
| PRD-007 | `LISTBOX_NAVIGATION` moves to the next item on `Down Arrow` and the previous on `Up Arrow`, stopping at the ends, and to the first item on `Home` and the last on `End`.                                             | LISTBOX_NAVIGATION | Current       |
| PRD-008 | `useRovingFocus` adds no React state, and a render whose recorded item states are unchanged, while the tab stop is still connected, writes no `tabindex`.                                                            | useRovingFocus     | Current       |

## Global Requirements

How the root [`requirements.md`](../../requirements.md) applies to this package.

| ID       | Surfaces | Applicability |
| -------- | -------- | ------------- |
| GPRD-004 |          | N/A           |

## Normative Sources

- APG: [Managing Focus Within Components Using a Roving tabindex](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_roving_tabindex)
- APG: [Radio Group keyboard interaction](https://www.w3.org/WAI/ARIA/apg/patterns/radio/#keyboard_interaction)
- APG: [Listbox keyboard interaction](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/#keyboard_interaction)
