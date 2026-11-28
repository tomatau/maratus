import { DISABLED, FIRST, LAST, mountRovingItems } from './rovingItemsField'

// The listbox stops at its ends and adds Home and End; roving-items-activation
// covers the rest.
describe('ChoiceControl listbox navigation', () => {
  it('REQ-068 REQ-071 PRD-030 moves to and selects the next enabled option with Down Arrow', () => {
    mountRovingItems('listbox', { initialValue: FIRST })

    cy.getByTestId(FIRST).focus().realPress('ArrowDown')

    cy.getByTestId(LAST)
      .should('have.focus')
      .and('have.attr', 'aria-selected', 'true')
    cy.getByTestId(DISABLED).should('have.attr', 'aria-selected', 'false')
  })

  it('REQ-068 stays on the last option with Down Arrow', () => {
    mountRovingItems('listbox', { initialValue: LAST })

    cy.getByTestId(LAST).focus().realPress('ArrowDown')

    cy.getByTestId(LAST)
      .should('have.focus')
      .and('have.attr', 'aria-selected', 'true')
  })

  it('REQ-069 REQ-071 PRD-030 moves to and selects the previous enabled option with Up Arrow', () => {
    mountRovingItems('listbox', { initialValue: LAST })

    cy.getByTestId(LAST).focus().realPress('ArrowUp')

    cy.getByTestId(FIRST)
      .should('have.focus')
      .and('have.attr', 'aria-selected', 'true')
  })

  it('REQ-069 stays on the first option with Up Arrow', () => {
    mountRovingItems('listbox', { initialValue: FIRST })

    cy.getByTestId(FIRST).focus().realPress('ArrowUp')

    cy.getByTestId(FIRST)
      .should('have.focus')
      .and('have.attr', 'aria-selected', 'true')
  })

  const END_CASES = [
    { from: LAST, key: 'Home', to: FIRST },
    { from: FIRST, key: 'End', to: LAST },
  ] as const

  for (const { from, key, to } of END_CASES) {
    it(`REQ-070 PRD-030 moves to and selects the ${key === 'Home' ? 'first' : 'last'} option with ${key}`, () => {
      mountRovingItems('listbox', { initialValue: from })

      cy.getByTestId(from).focus().realPress(key)

      cy.getByTestId(to)
        .should('have.focus')
        .and('have.attr', 'aria-selected', 'true')
    })

    it(`PRD-035 keeps ${key} from scrolling the page`, () => {
      mountRovingItems('listbox', { initialValue: from })
      cy.document().then((document) => {
        document.body.style.height = '200vh'
      })

      cy.getByTestId(from).focus().realPress(key)

      cy.window().its('scrollY').should('equal', 0)
    })
  }
})
