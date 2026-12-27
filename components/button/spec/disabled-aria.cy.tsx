import type { ButtonProps } from '../src'
import { Button } from '../src'

const roots = [
  {
    name: 'native button',
    tag: 'button',
    props: {},
    // HTML disabled already conveys the state.
    ariaDisabled: null,
  },
  {
    name: 'focusable native button',
    tag: 'button',
    props: { disabledBehavior: 'focusable' },
    ariaDisabled: 'true',
  },
  {
    name: 'custom root',
    tag: 'span',
    props: { as: 'span' },
    ariaDisabled: 'true',
  },
  {
    name: 'focusable custom root',
    tag: 'span',
    props: { as: 'span', disabledBehavior: 'focusable' },
    ariaDisabled: 'true',
  },
] satisfies {
  name: string
  tag: string
  props: ButtonProps
  ariaDisabled: string | null
}[]

describe('Button disabled ARIA', () => {
  for (const { name, tag, props, ariaDisabled } of roots) {
    for (const supplied of [false, true]) {
      it(`GREQ-002 GPRD-006 keeps a supplied ${supplied} aria-disabled while enabled and owns it while disabled on a ${name}`, () => {
        const view = (disabled: boolean) => (
          <Button
            {...props}
            aria-disabled={supplied}
            disabled={disabled}
          >
            Save
          </Button>
        )
        const assertState = (disabled: boolean) =>
          cy.get(tag).should(($button) => {
            expect($button[0].getAttribute('aria-disabled')).to.equal(
              disabled ? ariaDisabled : String(supplied),
            )
            expect($button[0].hasAttribute('disabled')).to.equal(
              disabled && ariaDisabled === null,
            )
          })

        cy.mount(view(false)).then(({ rerender }) => {
          assertState(false)
          cy.then(() => rerender(view(true)))
          assertState(true)
          cy.injectAxeAtRoot()
          cy.auditA11y()
          cy.then(() => rerender(view(false)))
          assertState(false)
        })
      })
    }
  }
})
