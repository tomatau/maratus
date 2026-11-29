import type { ButtonProps } from '../src'
import { Button } from '../src'

const HOOK_COLOUR = 'rgb(1, 2, 3)'

const ROOT_CASES = [
  { props: {}, root: 'native button' },
  { props: { as: 'div' }, root: 'custom root' },
] satisfies { props: Partial<ButtonProps>; root: string }[]

describe('Button default styles', () => {
  for (const { props, root } of ROOT_CASES) {
    it(`GPRD-005 applies the default and consumer classes to the ${root}`, () => {
      cy.mount(
        <Button
          {...props}
          className="consumer-root"
        >
          Press me
        </Button>,
      )

      cy.getRootElement()
        .should('have.attr', 'class')
        .and('contain', 'button')
        .and('contain', 'consumer-root')
    })

    it(`REQ-021 applies the focus styles to the ${root} on keyboard focus`, () => {
      cy.mount(<Button {...props}>Press me</Button>)

      cy.getRootElement().press(Cypress.Keyboard.Keys.TAB)

      cy.getRootElement().should('have.focus').assertStyleHook({
        property: 'outline-color',
        value: HOOK_COLOUR,
        variable: '--ara-button-focus',
      })
    })

    it(`REQ-022 leaves the focus styles off the ${root} on pointer focus`, () => {
      cy.mount(<Button {...props}>Press me</Button>)

      cy.getRootElement().realClick()

      cy.getRootElement()
        .should('have.focus')
        .and(($root) => {
          const element = $root.get(0)
          element.style.setProperty('--ara-button-focus', HOOK_COLOUR)

          expect(getComputedStyle(element).outlineColor).not.to.equal(
            HOOK_COLOUR,
          )
        })
    })

    it(`REQ-007 takes a focusable disabled ${root}'s background from the disabled token`, () => {
      cy.mount(
        <Button
          {...props}
          disabled
          disabledBehavior="focusable"
        >
          Press me
        </Button>,
      )

      cy.getRootElement().assertStyleHook({
        property: 'background-color',
        value: HOOK_COLOUR,
        variable: '--ara-button-bg--disabled',
      })
    })
  }
})
