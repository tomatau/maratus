import type { ChoiceControlDisabledBehavior } from '../src'
import type { FieldRootProps } from '@maratus-component/field'
import type { KeyboardEventHandler } from 'react'
import { FieldRoot } from '@maratus-component/field'
import { useState } from 'react'
import { ChoiceControl } from '../src'

const FIRST = 'first'
const DISABLED = 'disabled'
const LAST = 'last'

const ITEMS = [
  { disabled: false, value: FIRST },
  { disabled: true, value: DISABLED },
  { disabled: false, value: LAST },
]

type KeyboardFieldState = Pick<FieldRootProps, 'isLoading' | 'isReadOnly'>

type KeyboardOptions = {
  disabledBehavior?: ChoiceControlDisabledBehavior
  fieldState?: KeyboardFieldState
  initialValue?: string
  onKeyDown?: KeyboardEventHandler<HTMLElement>
}

describe('ChoiceControl radio-items activation', () => {
  describe('tab stop', () => {
    it('REQ-062 puts the tab stop on the first enabled item when none is selected', () => {
      mountRadioItems()

      cy.getByTestId(FIRST).should('have.attr', 'tabindex', '0')
      cy.getByTestId(DISABLED).should('have.attr', 'tabindex', '-1')
      cy.getByTestId(LAST).should('have.attr', 'tabindex', '-1')
    })

    it('REQ-062 puts the tab stop on the selected item', () => {
      mountRadioItems({ initialValue: LAST })

      cy.getByTestId(FIRST).should('have.attr', 'tabindex', '-1')
      cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
    })

    it('REQ-062 keeps the tab stop when the items remount', () => {
      mountRadioItems({ initialValue: LAST })

      cy.getByTestId('remount').click()

      cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
    })

    it('REQ-062 moves focus into the group at the selected item with Tab', () => {
      mountRadioItems({ initialValue: LAST })

      cy.getByTestId('before').focus().realPress('Tab')

      cy.getByTestId(LAST).should('have.focus')
    })
  })

  describe('arrow keys', () => {
    for (const key of ['ArrowRight', 'ArrowDown'] as const) {
      it(`REQ-063 REQ-066 moves to and selects the next enabled item with ${key}`, () => {
        mountRadioItems({ initialValue: FIRST })

        cy.getByTestId(FIRST).focus().realPress(key)

        cy.getByTestId(LAST)
          .should('have.focus')
          .and('have.attr', 'aria-checked', 'true')
        cy.getByTestId(DISABLED).should('have.attr', 'aria-checked', 'false')
      })

      it(`REQ-063 wraps from the last item to the first with ${key}`, () => {
        mountRadioItems({ initialValue: LAST })

        cy.getByTestId(LAST).focus().realPress(key)

        cy.getByTestId(FIRST)
          .should('have.focus')
          .and('have.attr', 'aria-checked', 'true')
      })
    }

    for (const key of ['ArrowLeft', 'ArrowUp'] as const) {
      it(`REQ-064 REQ-066 moves to and selects the previous enabled item with ${key}`, () => {
        mountRadioItems({ initialValue: LAST })

        cy.getByTestId(LAST).focus().realPress(key)

        cy.getByTestId(FIRST)
          .should('have.focus')
          .and('have.attr', 'aria-checked', 'true')
      })

      it(`REQ-064 wraps from the first item to the last with ${key}`, () => {
        mountRadioItems({ initialValue: FIRST })

        cy.getByTestId(FIRST).focus().realPress(key)

        cy.getByTestId(LAST)
          .should('have.focus')
          .and('have.attr', 'aria-checked', 'true')
      })
    }

    it('REQ-066 selects nothing while the field is loading', () => {
      mountRadioItems({ fieldState: { isLoading: true } })

      cy.getByTestId(FIRST).focus().realPress('ArrowRight')

      for (const item of ITEMS) {
        cy.getByTestId(item.value).should('have.attr', 'aria-checked', 'false')
      }
    })

    it('PRD-024 reaches a focusable disabled item without selecting it', () => {
      mountRadioItems({ disabledBehavior: 'focusable', initialValue: FIRST })

      cy.getByTestId(FIRST).focus().realPress('ArrowRight')

      cy.getByTestId(DISABLED)
        .should('have.focus')
        .and('have.attr', 'aria-checked', 'false')
      cy.getByTestId(FIRST).should('have.attr', 'aria-checked', 'true')
    })

    it('PRD-025 moves focus without changing the selection while readonly', () => {
      mountRadioItems({
        fieldState: { isReadOnly: true },
        initialValue: FIRST,
      })

      cy.getByTestId(FIRST).focus().realPress('ArrowRight')

      cy.getByTestId(LAST)
        .should('have.focus')
        .and('have.attr', 'aria-checked', 'false')
      cy.getByTestId(FIRST).should('have.attr', 'aria-checked', 'true')
    })

    it("PRD-026 GPRD-009 runs the consumer's key handler before moving", () => {
      const onKeyDown = cy.stub().as('keyDown')
      mountRadioItems({
        initialValue: FIRST,
        onKeyDown: (event) => {
          onKeyDown(document.activeElement === event.currentTarget)
        },
      })

      cy.getByTestId(FIRST).focus().realPress('ArrowRight')

      cy.get('@keyDown').should('have.been.calledOnceWith', true)
      cy.getByTestId(LAST).should('have.focus')
    })

    it('PRD-026 GPRD-010 does nothing when the consumer prevents default', () => {
      mountRadioItems({
        initialValue: FIRST,
        onKeyDown: (event) => event.preventDefault(),
      })

      cy.getByTestId(FIRST).focus().realPress('ArrowRight')

      cy.getByTestId(FIRST)
        .should('have.focus')
        .and('have.attr', 'aria-checked', 'true')
    })
  })

  describe('Space and Enter', () => {
    it('REQ-065 selects the focused item with Space', () => {
      mountRadioItems({ initialValue: FIRST })

      cy.getByTestId(LAST).focus().realPress('Space')

      cy.getByTestId(LAST).should('have.attr', 'aria-checked', 'true')
    })

    it('PRD-027 does not select with Enter', () => {
      mountRadioItems({ initialValue: FIRST })

      cy.getByTestId(LAST).focus().realPress('Enter')

      cy.getByTestId(LAST).should('have.attr', 'aria-checked', 'false')
    })

    for (const key of ['Space', 'ArrowDown'] as const) {
      it(`PRD-028 keeps ${key} from scrolling the page`, () => {
        mountRadioItems({ initialValue: FIRST })
        cy.document().then((document) => {
          document.body.style.height = '200vh'
        })

        cy.getByTestId(FIRST).focus().realPress(key)

        cy.window().its('scrollY').should('equal', 0)
      })
    }
  })

  describe('performance', () => {
    it('PRD-029 writes no tabindex on a render that keeps the tab stop', () => {
      mountRadioItems({ initialValue: FIRST })
      observeTabIndexWrites()

      cy.getByTestId('rerender').click()

      cy.getByTestId('renders').should('have.text', '1')
      cy.get('@writes').should('have.length', 0)
    })

    it('PRD-029 writes tabindex on just two items when the tab stop moves', () => {
      mountRadioItems({ initialValue: FIRST })
      observeTabIndexWrites()

      cy.getByTestId(LAST).click()

      cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
      cy.get('@writes').should('have.length', 2)
    })
  })
})

function RadioItemsField(props: KeyboardOptions) {
  const [value, setValue] = useState(props.initialValue ?? null)
  const [renders, setRenders] = useState(0)
  const [mounts, setMounts] = useState(0)

  return (
    <FieldRoot
      label="Keyboard field"
      name="keyboard-field"
      {...props.fieldState}
    >
      <button data-testid="before">Before</button>
      <ChoiceControl
        disabledBehavior={props.disabledBehavior}
        mode="radio-items"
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

function mountRadioItems(options: KeyboardOptions = {}) {
  cy.mount(<RadioItemsField {...options} />)
}

// Records each tabindex write inside the group from this point on.
function observeTabIndexWrites() {
  cy.getByTestId('control').then(([control]) => {
    const writes: MutationRecord[] = []
    new MutationObserver((records) => writes.push(...records)).observe(
      control,
      { attributeFilter: ['tabindex'], subtree: true },
    )
    cy.wrap(writes).as('writes')
  })
}
