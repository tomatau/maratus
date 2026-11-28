import type { Navigation } from '../src'
import type { KeyboardEventHandler } from 'react'
import { useState } from 'react'
import { RADIO_NAVIGATION, useRovingFocus } from '../src'

type FixtureItem = { disabled?: boolean; value: string }

type FixtureProps = {
  disabledBehavior?: 'focusable' | 'native'
  initialValue?: string
  items?: readonly FixtureItem[]
  navigation?: Navigation
  onKeyDown?: KeyboardEventHandler<HTMLElement>
  selectsOnMove?: boolean
}

const ITEMS = [{ value: 'a' }, { value: 'b' }, { value: 'c' }]

describe('useRovingFocus', () => {
  describe('tab stop', () => {
    it('PRD-002 puts the tab stop on the first item when none is selected', () => {
      cy.mount(<Fixture />)

      cy.getByTestId('a').should('have.attr', 'tabindex', '0')
      cy.getByTestId('b').should('have.attr', 'tabindex', '-1')
    })

    it('PRD-002 moves the tab stop to a newly selected item', () => {
      cy.mount(<Fixture initialValue="a" />)

      cy.getByTestId('c').click()

      cy.getByTestId('c').should('have.attr', 'tabindex', '0')
      cy.getByTestId('a').should('have.attr', 'tabindex', '-1')
    })

    it('PRD-003 skips a natively disabled item for the tab stop', () => {
      cy.mount(
        <Fixture items={[{ disabled: true, value: 'a' }, ...ITEMS.slice(1)]} />,
      )

      cy.getByTestId('b').should('have.attr', 'tabindex', '0')
    })

    it('PRD-003 lets a focusable disabled item hold the tab stop', () => {
      cy.mount(
        <Fixture
          disabledBehavior="focusable"
          items={[{ disabled: true, value: 'a' }, ...ITEMS.slice(1)]}
        />,
      )

      cy.getByTestId('a').should('have.attr', 'tabindex', '0')
    })
  })

  describe('moveFocus', () => {
    it('PRD-004 moves focus with a mapped key without scrolling the page', () => {
      cy.mount(<Fixture />)
      cy.document().then((document) => {
        document.body.style.height = '200vh'
      })

      cy.getByTestId('a').focus().realPress('ArrowDown')

      cy.getByTestId('b').should('have.focus')
      cy.window().its('scrollY').should('equal', 0)
    })

    it('PRD-004 renders each item with tabindex -1 until the effect promotes one', () => {
      cy.mount(<Fixture initialValue="a" />)

      cy.getByTestId('b').should('have.attr', 'tabindex', '-1')
      cy.getByTestId('c').should('have.attr', 'tabindex', '-1')
    })

    it('PRD-004 runs the given onKeyDown before moving focus', () => {
      const keyDown = cy.stub().as('keyDown')
      cy.mount(
        <Fixture
          onKeyDown={(event) =>
            keyDown(document.activeElement === event.currentTarget)
          }
        />,
      )

      cy.getByTestId('a').focus().realPress('ArrowDown')

      cy.get('@keyDown').should('have.been.calledOnceWith', true)
      cy.getByTestId('b').should('have.focus')
    })

    it('PRD-004 does not move focus when the given onKeyDown prevents default', () => {
      cy.mount(<Fixture onKeyDown={(event) => event.preventDefault()} />)

      cy.getByTestId('a').focus().realPress('ArrowDown')

      cy.getByTestId('a').should('have.focus')
    })

    it('PRD-004 leaves an unmapped key alone', () => {
      cy.mount(<Fixture />)

      cy.getByTestId('a').focus().realPress('Home')

      cy.getByTestId('a').should('have.focus')
    })

    it('PRD-005 selects the item it reaches when asked', () => {
      cy.mount(
        <Fixture
          initialValue="a"
          selectsOnMove
        />,
      )

      cy.getByTestId('a').focus().realPress('ArrowDown')

      cy.getByTestId('b').should('have.attr', 'aria-checked', 'true')
    })

    it('PRD-005 leaves the selection when not asked', () => {
      cy.mount(<Fixture initialValue="a" />)

      cy.getByTestId('a').focus().realPress('ArrowDown')

      cy.getByTestId('b').should('have.attr', 'aria-checked', 'false')
    })

    it('PRD-005 does not select an aria-disabled item it reaches', () => {
      cy.mount(
        <Fixture
          disabledBehavior="focusable"
          initialValue="a"
          items={[ITEMS[0], { disabled: true, value: 'b' }, ITEMS[2]]}
          selectsOnMove
        />,
      )

      cy.getByTestId('b').then(([item]) => {
        item.addEventListener('click', cy.stub().as('click'))
      })

      cy.getByTestId('a').focus().realPress('ArrowDown')

      cy.getByTestId('b').should('have.focus')
      cy.get('@click').should('not.have.been.called')
    })
  })

  describe('performance', () => {
    it('PRD-008 writes no tabindex on a render that keeps the tab stop', () => {
      cy.mount(<Fixture initialValue="a" />)
      observeTabIndexWrites()

      cy.getByTestId('rerender').click()

      cy.getByTestId('renders').should('have.text', '1')
      cy.get('@writes').should('have.length', 0)
    })

    it('PRD-008 restores the tab stop when the items remount', () => {
      cy.mount(<Fixture initialValue="c" />)

      cy.getByTestId('remount').click()

      cy.getByTestId('c').should('have.attr', 'tabindex', '0')
    })
  })
})

function Fixture({
  disabledBehavior = 'native',
  initialValue,
  items = ITEMS,
  navigation = RADIO_NAVIGATION,
  onKeyDown,
  selectsOnMove = false,
}: FixtureProps) {
  const [value, setValue] = useState(initialValue)
  const [renders, setRenders] = useState(0)
  const [mounts, setMounts] = useState(0)
  const rovingFocus = useRovingFocus(disabledBehavior)

  return (
    <>
      <div
        data-testid="container"
        ref={rovingFocus.containerRef}
      >
        {items.map((item) => {
          const isSelected = value === item.value

          return (
            <div
              aria-checked={isSelected}
              aria-disabled={item.disabled ? true : undefined}
              data-testid={item.value}
              key={`${item.value}-${mounts}`}
              role="radio"
              {...rovingFocus.getItemProps(
                {
                  onClick: () => {
                    if (!item.disabled) setValue(item.value)
                  },
                  onKeyDown,
                },
                {
                  isDisabled: Boolean(item.disabled),
                  isSelected,
                  navigation,
                  selectsOnMove,
                },
              )}
            >
              {item.value}
            </div>
          )
        })}
      </div>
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
    </>
  )
}

// Records each tabindex write inside the container from this point on.
function observeTabIndexWrites() {
  cy.getByTestId('container').then(([container]) => {
    const writes: MutationRecord[] = []
    new MutationObserver((records) => writes.push(...records)).observe(
      container,
      { attributeFilter: ['tabindex'], subtree: true },
    )
    cy.wrap(writes).as('writes')
  })
}
