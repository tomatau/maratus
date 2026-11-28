import type { ChoiceControlDisabledBehavior } from '../src'
import type { FieldRootProps } from '@maratus-component/field'
import type { KeyboardEventHandler } from 'react'
import { FieldRoot } from '@maratus-component/field'
import { useState } from 'react'
import { ChoiceControl } from '../src'

// Shared by the radio-items and listbox activation specs.

export const FIRST = 'first'
export const DISABLED = 'disabled'
export const LAST = 'last'

export const ITEMS = [
  { disabled: false, value: FIRST },
  { disabled: true, value: DISABLED },
  { disabled: false, value: LAST },
]

type RovingFieldState = Pick<FieldRootProps, 'isLoading' | 'isReadOnly'>

export type RovingItemsOptions = {
  disabledBehavior?: ChoiceControlDisabledBehavior
  fieldState?: RovingFieldState
  initialValue?: string
  onKeyDown?: KeyboardEventHandler<HTMLElement>
}

type RovingItemsMode = 'listbox' | 'radio-items'

function RovingItemsField(
  props: RovingItemsOptions & { mode: RovingItemsMode },
) {
  const [value, setValue] = useState(props.initialValue ?? null)
  const [renders, setRenders] = useState(0)
  const [mounts, setMounts] = useState(0)

  return (
    <FieldRoot
      label="Roving field"
      name="roving-field"
      {...props.fieldState}
    >
      <button data-testid="before">Before</button>
      <ChoiceControl
        disabledBehavior={props.disabledBehavior}
        mode={props.mode}
      >
        {({ choiceControlProps, getChoiceItemProps }) => (
          <div
            data-testid="control"
            {...choiceControlProps}
          >
            {ITEMS.map((item) => (
              <div
                data-testid={item.value}
                key={`${item.value}-${mounts}`}
                {...getChoiceItemProps({
                  disabled: item.disabled,
                  isSelected: value === item.value,
                  onClick: () => setValue(item.value),
                  onKeyDown: props.onKeyDown,
                })}
              >
                {item.value}
              </div>
            ))}
          </div>
        )}
      </ChoiceControl>
      <button
        data-testid="rerender"
        onClick={() => setRenders((count) => count + 1)}
      >
        Re-render
      </button>
      <output data-testid="renders">{renders}</output>
      <button
        data-testid="remount"
        onClick={() => setMounts((count) => count + 1)}
      >
        Remount
      </button>
    </FieldRoot>
  )
}

export function mountRovingItems(
  mode: RovingItemsMode,
  options: RovingItemsOptions = {},
) {
  cy.mount(
    <RovingItemsField
      mode={mode}
      {...options}
    />,
  )
}

// Records each tabindex write inside the group from this point on.
export function observeTabIndexWrites() {
  cy.getByTestId('control').then(([control]) => {
    const writes: MutationRecord[] = []
    new MutationObserver((records) => writes.push(...records)).observe(
      control,
      { attributeFilter: ['tabindex'], subtree: true },
    )
    cy.wrap(writes).as('writes')
  })
}
