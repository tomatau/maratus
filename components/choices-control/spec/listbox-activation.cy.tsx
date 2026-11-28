import type { ChoicesControlDisabledBehavior } from '../src'
import type { FieldRootProps } from '@maratus-component/field'
import type { KeyboardEventHandler } from 'react'
import { FieldRoot } from '@maratus-component/field'
import { useState } from 'react'
import { ChoicesControl } from '../src'

const FIRST = 'first'
const DISABLED = 'disabled'
const LAST = 'last'

const ITEMS = [
  { disabled: false, value: FIRST },
  { disabled: true, value: DISABLED },
  { disabled: false, value: LAST },
]

type ListboxOptions = {
  disabledBehavior?: ChoicesControlDisabledBehavior
  fieldState?: Pick<FieldRootProps, 'isLoading' | 'isReadOnly'>
  initialValues?: readonly string[]
  onKeyDown?: KeyboardEventHandler<HTMLElement>
}

describe('ChoicesControl listbox activation', () => {
  describe('tab stop', () => {
    it('REQ-056 puts the tab stop on the first enabled option when none is selected', () => {
      mountListbox()

      cy.getByTestId(FIRST).should('have.attr', 'tabindex', '0')
      cy.getByTestId(DISABLED).should('have.attr', 'tabindex', '-1')
      cy.getByTestId(LAST).should('have.attr', 'tabindex', '-1')
    })

    it('REQ-056 puts the tab stop on the first selected option', () => {
      mountListbox({ initialValues: [LAST] })

      cy.getByTestId(FIRST).should('have.attr', 'tabindex', '-1')
      cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
    })

    it('REQ-056 moves focus into the listbox at the first selected option with Tab', () => {
      mountListbox({ initialValues: [LAST] })

      cy.getByTestId('before').focus().realPress('Tab')

      cy.getByTestId(LAST).should('have.focus')
    })
  })

  describe('navigation keys', () => {
    it('REQ-057 REQ-061 PRD-026 moves to the next enabled option with Down Arrow, keeping the selection', () => {
      mountListbox({ initialValues: [FIRST] })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.getByTestId(LAST)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'false')
      cy.getByTestId(FIRST).should('have.attr', 'aria-selected', 'true')
    })

    it('REQ-057 stays on the last option with Down Arrow', () => {
      mountListbox()

      cy.getByTestId(LAST).focus().realPress('ArrowDown')

      cy.getByTestId(LAST).should('have.focus')
    })

    it('REQ-058 REQ-061 moves to the previous enabled option with Up Arrow', () => {
      mountListbox()

      cy.getByTestId(LAST).focus().realPress('ArrowUp')

      cy.getByTestId(FIRST).should('have.focus')
    })

    it('REQ-058 stays on the first option with Up Arrow', () => {
      mountListbox()

      cy.getByTestId(FIRST).focus().realPress('ArrowUp')

      cy.getByTestId(FIRST).should('have.focus')
    })

    const ENDS = [
      { from: LAST, key: 'Home', to: FIRST },
      { from: FIRST, key: 'End', to: LAST },
    ] as const

    for (const { from, key, to } of ENDS) {
      it(`REQ-059 moves to the ${key === 'Home' ? 'first' : 'last'} option with ${key}`, () => {
        mountListbox()

        cy.getByTestId(from).focus().realPress(key)

        cy.getByTestId(to).should('have.focus')
      })
    }

    it('PRD-028 reaches a focusable disabled option without toggling it', () => {
      mountListbox({ disabledBehavior: 'focusable' })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')
      cy.getByTestId(DISABLED).should('have.focus').realPress('Space')

      cy.getByTestId(DISABLED).should('have.attr', 'aria-selected', 'false')
    })

    it('PRD-029 moves focus between options while readonly', () => {
      mountListbox({ fieldState: { isReadOnly: true } })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.getByTestId(LAST).should('have.focus')
    })

    it("PRD-030 GPRD-009 runs the consumer's key handler before moving", () => {
      const onKeyDown = cy.stub().as('keyDown')
      mountListbox({
        onKeyDown: (event) => {
          onKeyDown(document.activeElement === event.currentTarget)
        },
      })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.get('@keyDown').should('have.been.calledOnceWith', true)
      cy.getByTestId(LAST).should('have.focus')
    })

    it('PRD-030 GPRD-010 does nothing when the consumer prevents default', () => {
      mountListbox({ onKeyDown: (event) => event.preventDefault() })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.getByTestId(FIRST).should('have.focus')
    })
  })

  describe('Space and Enter', () => {
    it('REQ-060 toggles the focused option with Space', () => {
      mountListbox({ initialValues: [FIRST] })

      cy.getByTestId(LAST).focus().realPress('Space')
      cy.getByTestId(LAST).should('have.attr', 'aria-selected', 'true')
      cy.getByTestId(FIRST).focus().realPress('Space')

      cy.getByTestId(FIRST).should('have.attr', 'aria-selected', 'false')
      cy.getByTestId(LAST).should('have.attr', 'aria-selected', 'true')
    })

    it('REQ-061 toggles nothing with Space while the field is loading', () => {
      mountListbox({ fieldState: { isLoading: true } })

      cy.getByTestId(FIRST).focus().realPress('Space')

      cy.getByTestId(FIRST).should('have.attr', 'aria-selected', 'false')
    })

    it('PRD-027 does not toggle with Enter', () => {
      mountListbox()

      cy.getByTestId(FIRST).focus().realPress('Enter')

      cy.getByTestId(FIRST).should('have.attr', 'aria-selected', 'false')
    })

    for (const key of ['Space', 'ArrowDown', 'Home', 'End'] as const) {
      it(`PRD-031 keeps ${key} from scrolling the page`, () => {
        mountListbox()
        cy.document().then((document) => {
          document.body.style.height = '200vh'
        })

        cy.getByTestId(FIRST).focus().realPress(key)

        cy.window().its('scrollY').should('equal', 0)
      })
    }
  })

  describe('performance', () => {
    it('PRD-032 writes no tabindex on a render that keeps the tab stop', () => {
      mountListbox({ initialValues: [FIRST] })
      observeTabIndexWrites()

      cy.getByTestId('rerender').click()

      cy.getByTestId('renders').should('have.text', '1')
      cy.get('@writes').should('have.length', 0)
    })

    it('PRD-032 writes tabindex on just two options when the tab stop moves', () => {
      mountListbox({ initialValues: [LAST] })
      observeTabIndexWrites()

      cy.getByTestId(FIRST).click()

      cy.getByTestId(FIRST).should('have.attr', 'tabindex', '0')
      cy.get('@writes').should('have.length', 2)
    })
  })
})

function ListboxField(props: ListboxOptions) {
  const [values, setValues] = useState(props.initialValues ?? [])
  const [renders, setRenders] = useState(0)

  return (
    <FieldRoot
      label="Listbox field"
      name="listbox-field"
      {...props.fieldState}
    >
      <button data-testid="before">Before</button>
      <ChoicesControl
        disabledBehavior={props.disabledBehavior}
        mode="listbox"
      >
        {({ choicesControlProps, getChoicesItemProps }) => (
          <div
            data-testid="control"
            {...choicesControlProps}
          >
            {ITEMS.map((item) => (
              <div
                data-testid={item.value}
                key={item.value}
                {...getChoicesItemProps({
                  disabled: item.disabled,
                  isSelected: values.includes(item.value),
                  onClick: () =>
                    setValues((current) =>
                      current.includes(item.value)
                        ? current.filter((value) => value !== item.value)
                        : [...current, item.value],
                    ),
                  onKeyDown: props.onKeyDown,
                })}
              >
                {item.value}
              </div>
            ))}
          </div>
        )}
      </ChoicesControl>
      <button
        data-testid="rerender"
        onClick={() => setRenders((count) => count + 1)}
      >
        Re-render
      </button>
      <output data-testid="renders">{renders}</output>
    </FieldRoot>
  )
}

function mountListbox(options: ListboxOptions = {}) {
  cy.mount(<ListboxField {...options} />)
}

// Records each tabindex write inside the listbox from this point on.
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
