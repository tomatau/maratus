import { DISABLED, FIRST, LAST, mountRovingItems } from './rovingItemsField'

// Radio items wrap on all four arrows; roving-items-activation covers the rest.
describe('ChoiceControl radio-items navigation', () => {
  for (const key of ['ArrowRight', 'ArrowDown'] as const) {
    it(`REQ-063 REQ-066 moves to and selects the next enabled item with ${key}`, () => {
      mountRovingItems('radio-items', { initialValue: FIRST })

      cy.getByTestId(FIRST).focus().realPress(key)

      cy.getByTestId(LAST)
        .should('have.focus')
        .and('have.attr', 'aria-checked', 'true')
      cy.getByTestId(DISABLED).should('have.attr', 'aria-checked', 'false')
    })

    it(`REQ-063 wraps from the last item to the first with ${key}`, () => {
      mountRovingItems('radio-items', { initialValue: LAST })

      cy.getByTestId(LAST).focus().realPress(key)

      cy.getByTestId(FIRST)
        .should('have.focus')
        .and('have.attr', 'aria-checked', 'true')
    })
  }

  for (const key of ['ArrowLeft', 'ArrowUp'] as const) {
    it(`REQ-064 REQ-066 moves to and selects the previous enabled item with ${key}`, () => {
      mountRovingItems('radio-items', { initialValue: LAST })

      cy.getByTestId(LAST).focus().realPress(key)

      cy.getByTestId(FIRST)
        .should('have.focus')
        .and('have.attr', 'aria-checked', 'true')
    })

    it(`REQ-064 wraps from the first item to the last with ${key}`, () => {
      mountRovingItems('radio-items', { initialValue: FIRST })

      cy.getByTestId(FIRST).focus().realPress(key)

      cy.getByTestId(LAST)
        .should('have.focus')
        .and('have.attr', 'aria-checked', 'true')
    })
  }
})
