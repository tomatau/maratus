import type { RovingItemsOptions } from './rovingItemsField'
import {
  DISABLED,
  FIRST,
  ITEMS,
  LAST,
  mountRovingItems,
  observeTabIndexWrites,
} from './rovingItemsField'

// The contract radio items and the listbox share; navigation keys differ.
const MODE_CASES = [
  {
    ids: {
      focusable: 'PRD-024',
      handler: 'PRD-026',
      loading: 'REQ-066',
      performance: 'PRD-029',
      readOnly: 'PRD-025',
      scroll: 'PRD-028',
      selectsOnSpace: 'REQ-065',
      skipsEnter: 'PRD-027',
      tabStop: 'REQ-062',
    },
    mode: 'radio-items',
    selected: 'aria-checked',
  },
  {
    ids: {
      focusable: 'PRD-032',
      handler: 'PRD-034',
      loading: 'REQ-071',
      performance: 'PRD-029',
      readOnly: 'PRD-033',
      scroll: 'PRD-035',
      selectsOnSpace: 'PRD-031',
      skipsEnter: 'PRD-031',
      tabStop: 'REQ-067',
    },
    mode: 'listbox',
    selected: 'aria-selected',
  },
] as const

for (const { ids, mode, selected } of MODE_CASES) {
  const mount = (options?: RovingItemsOptions) =>
    mountRovingItems(mode, options)

  describe(`ChoiceControl ${mode} activation`, () => {
    describe('tab stop', () => {
      it(`${ids.tabStop} puts the tab stop on the first enabled item when none is selected`, () => {
        mount()

        cy.getByTestId(FIRST).should('have.attr', 'tabindex', '0')
        cy.getByTestId(DISABLED).should('have.attr', 'tabindex', '-1')
        cy.getByTestId(LAST).should('have.attr', 'tabindex', '-1')
      })

      it(`${ids.tabStop} puts the tab stop on the selected item`, () => {
        mount({ initialValue: LAST })

        cy.getByTestId(FIRST).should('have.attr', 'tabindex', '-1')
        cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
      })

      it(`${ids.tabStop} keeps the tab stop when the items remount`, () => {
        mount({ initialValue: LAST })

        cy.getByTestId('remount').click()

        cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
      })

      it(`${ids.tabStop} moves focus in at the selected item with Tab`, () => {
        mount({ initialValue: LAST })

        cy.getByTestId('before').focus().realPress('Tab')

        cy.getByTestId(LAST).should('have.focus')
      })
    })

    describe('blocked selection', () => {
      it(`${ids.loading} selects nothing while the field is loading`, () => {
        mount({ fieldState: { isLoading: true } })

        cy.getByTestId(FIRST).focus().realPress('ArrowDown')

        for (const item of ITEMS) {
          cy.getByTestId(item.value).should('have.attr', selected, 'false')
        }
      })

      it(`${ids.focusable} reaches a focusable disabled item without selecting it`, () => {
        mount({ disabledBehavior: 'focusable', initialValue: FIRST })

        cy.getByTestId(FIRST).focus().realPress('ArrowDown')

        cy.getByTestId(DISABLED)
          .should('have.focus')
          .and('have.attr', selected, 'false')
        cy.getByTestId(FIRST).should('have.attr', selected, 'true')
      })

      it(`${ids.readOnly} moves focus without changing the selection while readonly`, () => {
        mount({ fieldState: { isReadOnly: true }, initialValue: FIRST })

        cy.getByTestId(FIRST).focus().realPress('ArrowDown')

        cy.getByTestId(LAST)
          .should('have.focus')
          .and('have.attr', selected, 'false')
        cy.getByTestId(FIRST).should('have.attr', selected, 'true')
      })
    })

    describe('consumer handlers', () => {
      it(`${ids.handler} GPRD-009 runs the consumer's key handler before moving`, () => {
        const onKeyDown = cy.stub().as('keyDown')
        mount({
          initialValue: FIRST,
          onKeyDown: (event) => {
            onKeyDown(document.activeElement === event.currentTarget)
          },
        })

        cy.getByTestId(FIRST).focus().realPress('ArrowDown')

        cy.get('@keyDown').should('have.been.calledOnceWith', true)
        cy.getByTestId(LAST).should('have.focus')
      })

      it(`${ids.handler} GPRD-010 does nothing when the consumer prevents default`, () => {
        mount({
          initialValue: FIRST,
          onKeyDown: (event) => event.preventDefault(),
        })

        cy.getByTestId(FIRST).focus().realPress('ArrowDown')

        cy.getByTestId(FIRST)
          .should('have.focus')
          .and('have.attr', selected, 'true')
      })
    })

    describe('Space and Enter', () => {
      it(`${ids.selectsOnSpace} selects the focused item with Space`, () => {
        mount({ initialValue: FIRST })

        cy.getByTestId(LAST).focus().realPress('Space')

        cy.getByTestId(LAST).should('have.attr', selected, 'true')
      })

      it(`${ids.skipsEnter} does not select with Enter`, () => {
        mount({ initialValue: FIRST })

        cy.getByTestId(LAST).focus().realPress('Enter')

        cy.getByTestId(LAST).should('have.attr', selected, 'false')
      })

      for (const key of ['Space', 'ArrowDown'] as const) {
        it(`${ids.scroll} keeps ${key} from scrolling the page`, () => {
          mount({ initialValue: FIRST })
          cy.document().then((document) => {
            document.body.style.height = '200vh'
          })

          cy.getByTestId(FIRST).focus().realPress(key)

          cy.window().its('scrollY').should('equal', 0)
        })
      }
    })

    describe('performance', () => {
      it(`${ids.performance} writes no tabindex on a render that keeps the tab stop`, () => {
        mount({ initialValue: FIRST })
        observeTabIndexWrites()

        cy.getByTestId('rerender').click()

        cy.getByTestId('renders').should('have.text', '1')
        cy.get('@writes').should('have.length', 0)
      })

      it(`${ids.performance} writes tabindex on just two items when the tab stop moves`, () => {
        mount({ initialValue: FIRST })
        observeTabIndexWrites()

        cy.getByTestId(LAST).click()

        cy.getByTestId(LAST).should('have.attr', 'tabindex', '0')
        cy.get('@writes').should('have.length', 2)
      })
    })
  })
}
