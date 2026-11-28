import type { RovingItemsOptions } from './rovingItemsField'
import {
  DISABLED,
  FIRST,
  ITEMS,
  LAST,
  mountRovingItems,
  observeTabIndexWrites,
} from './rovingItemsField'

const mountListbox = (options?: RovingItemsOptions) =>
  mountRovingItems('listbox', options)

describe('ChoiceControl listbox activation', () => {
  describe('tab stop', () => {
    it('REQ-067 puts the tab stop on the first enabled option when none is selected', () => {
      mountListbox()

      cy.getByTestId(FIRST).should('have.attr', 'tabindex', '0')
      cy.getByTestId(DISABLED).should('have.attr', 'tabindex', '-1')
      cy.getByTestId(LAST).should('have.attr', 'tabindex', '-1')
    })

    it('REQ-067 puts the tab stop on the selected option', () => {
      mountListbox({ initialValue: LAST })

      cy.getByTestId(FIRST).should('have.attr', 'tabindex', '-1')
      cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
    })

    it('REQ-067 moves focus into the listbox at the selected option with Tab', () => {
      mountListbox({ initialValue: LAST })

      cy.getByTestId('before').focus().realPress('Tab')

      cy.getByTestId(LAST).should('have.focus')
    })
  })

  describe('navigation keys', () => {
    it('REQ-068 REQ-071 PRD-030 moves to and selects the next enabled option with Down Arrow', () => {
      mountListbox({ initialValue: FIRST })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.getByTestId(LAST)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'true')
      cy.getByTestId(DISABLED).should('have.attr', 'aria-selected', 'false')
    })

    it('REQ-068 stays on the last option with Down Arrow', () => {
      mountListbox({ initialValue: LAST })

      cy.getByTestId(LAST).focus().realPress('ArrowDown')

      cy.getByTestId(LAST)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'true')
    })

    it('REQ-069 REQ-071 PRD-030 moves to and selects the previous enabled option with Up Arrow', () => {
      mountListbox({ initialValue: LAST })

      cy.getByTestId(LAST).focus().realPress('ArrowUp')

      cy.getByTestId(FIRST)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'true')
    })

    it('REQ-069 stays on the first option with Up Arrow', () => {
      mountListbox({ initialValue: FIRST })

      cy.getByTestId(FIRST).focus().realPress('ArrowUp')

      cy.getByTestId(FIRST)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'true')
    })

    const ENDS = [
      { from: LAST, key: 'Home', to: FIRST },
      { from: FIRST, key: 'End', to: LAST },
    ] as const

    for (const { from, key, to } of ENDS) {
      it(`REQ-070 PRD-030 moves to and selects the ${key === 'Home' ? 'first' : 'last'} option with ${key}`, () => {
        mountListbox({ initialValue: from })

        cy.getByTestId(from).focus().realPress(key)

        cy.getByTestId(to)
          .should('have.focus')
          .and('have.attr', 'aria-selected', 'true')
      })
    }

    it('REQ-071 selects nothing while the field is loading', () => {
      mountListbox({ fieldState: { isLoading: true } })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      for (const item of ITEMS) {
        cy.getByTestId(item.value).should('have.attr', 'aria-selected', 'false')
      }
    })

    it('PRD-032 reaches a focusable disabled option without selecting it', () => {
      mountListbox({ disabledBehavior: 'focusable', initialValue: FIRST })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.getByTestId(DISABLED)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'false')
      cy.getByTestId(FIRST).should('have.attr', 'aria-selected', 'true')
    })

    it('PRD-033 moves focus without changing the selection while readonly', () => {
      mountListbox({ fieldState: { isReadOnly: true }, initialValue: FIRST })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.getByTestId(LAST)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'false')
      cy.getByTestId(FIRST).should('have.attr', 'aria-selected', 'true')
    })

    it("PRD-034 GPRD-009 runs the consumer's key handler before moving", () => {
      const onKeyDown = cy.stub().as('keyDown')
      mountListbox({
        initialValue: FIRST,
        onKeyDown: (event) => {
          onKeyDown(document.activeElement === event.currentTarget)
        },
      })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.get('@keyDown').should('have.been.calledOnceWith', true)
      cy.getByTestId(LAST).should('have.focus')
    })

    it('PRD-034 GPRD-010 does nothing when the consumer prevents default', () => {
      mountListbox({
        initialValue: FIRST,
        onKeyDown: (event) => event.preventDefault(),
      })

      cy.getByTestId(FIRST).focus().realPress('ArrowDown')

      cy.getByTestId(FIRST)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'true')
    })
  })

  describe('Space and Enter', () => {
    it('PRD-031 selects the focused option with Space', () => {
      mountListbox({ initialValue: FIRST })

      cy.getByTestId(LAST).focus().realPress('Space')

      cy.getByTestId(LAST).should('have.attr', 'aria-selected', 'true')
    })

    it('PRD-031 does not select with Enter', () => {
      mountListbox({ initialValue: FIRST })

      cy.getByTestId(LAST).focus().realPress('Enter')

      cy.getByTestId(LAST).should('have.attr', 'aria-selected', 'false')
    })

    for (const key of ['Space', 'ArrowDown', 'Home', 'End'] as const) {
      it(`PRD-035 keeps ${key} from scrolling the page`, () => {
        mountListbox({ initialValue: FIRST })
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
      mountListbox({ initialValue: FIRST })
      observeTabIndexWrites()

      cy.getByTestId('rerender').click()

      cy.getByTestId('renders').should('have.text', '1')
      cy.get('@writes').should('have.length', 0)
    })

    it('PRD-029 writes tabindex on just two options when the tab stop moves', () => {
      mountListbox({ initialValue: FIRST })
      observeTabIndexWrites()

      cy.getByTestId(LAST).click()

      cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
      cy.get('@writes').should('have.length', 2)
    })
  })
})
