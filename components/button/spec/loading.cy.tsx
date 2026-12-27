import type { ButtonProps } from '../src'
import { getByRole } from '@testing-library/react'
import { Button } from '../src'

const roots = [
  { name: 'native button', tag: 'button', props: {}, tabIndex: null },
  {
    name: 'focusable native button',
    tag: 'button',
    props: { disabledBehavior: 'focusable' },
    tabIndex: null,
  },
  { name: 'custom root', tag: 'span', props: { as: 'span' }, tabIndex: '0' },
  {
    name: 'focusable custom root',
    tag: 'span',
    props: { as: 'span', disabledBehavior: 'focusable' },
    tabIndex: '0',
  },
] satisfies {
  name: string
  tag: string
  props: ButtonProps
  tabIndex: string | null
}[]

describe('Button loading', () => {
  for (const { name, tag, props, tabIndex } of roots) {
    it(`PRD-001 PRD-015 REQ-008 GPRD-008 exposes loading and leaves activation, focus, and the disabled state unchanged on a ${name}`, () => {
      const onClick = cy.stub().as('onClick')
      const onBlur = cy.stub().as('onBlur')
      const view = (isLoading: boolean) => (
        <Button
          {...props}
          isLoading={isLoading}
          onBlur={onBlur}
          onClick={onClick}
        >
          Save
        </Button>
      )
      let calls = 0
      const assertState = (isLoading: boolean) => {
        cy.get(tag)
          .parent()
          .should(($container) => {
            const button = getByRole($container[0], 'button', {
              name: 'Save',
              busy: isLoading,
            })
            expect(button.getAttribute('aria-busy')).to.equal(
              isLoading ? 'true' : null,
            )
            expect(button.getAttribute('data-loading')).to.equal(
              isLoading ? '' : null,
            )
            expect(button.getAttribute('aria-disabled')).to.equal(null)
            expect(button.hasAttribute('disabled')).to.equal(false)
            expect(button.getAttribute('tabindex')).to.equal(tabIndex)
          })
        cy.get(tag).realClick().should('be.focused')
        cy.realPress('Enter')
        cy.realPress('Space')
        calls += 3
        cy.get('@onClick').should('have.callCount', calls)
      }

      cy.mount(view(false)).then(({ rerender }) => {
        assertState(false)
        cy.then(() => rerender(view(true)))
        assertState(true)
        cy.injectAxeAtRoot()
        cy.auditA11y()
        cy.then(() => rerender(view(false)))
        assertState(false)
        cy.get('@onBlur').should('not.have.been.called')
      })
    })

    for (const supplied of [false, true]) {
      it(`PRD-005 keeps an authored ${supplied} aria-busy while idle and loading on a ${name}`, () => {
        const view = (isLoading: boolean) => (
          <Button
            {...props}
            aria-busy={supplied}
            isLoading={isLoading}
          >
            Save
          </Button>
        )

        cy.mount(view(false)).then(({ rerender }) => {
          cy.get(tag).should('have.attr', 'aria-busy', String(supplied))
          cy.then(() => rerender(view(true)))
          cy.get(tag).should('have.attr', 'data-loading', '')
          cy.get(tag).should('have.attr', 'aria-busy', String(supplied))
        })
      })
    }
  }

  it('GPRD-008 a loading submit button still submits its form', () => {
    const onSubmit = cy.stub().as('onSubmit')

    cy.mount(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <Button
          isLoading
          type="submit"
        >
          Search
        </Button>
      </form>,
    )

    cy.get('button').realClick()
    cy.get('@onSubmit').should('have.been.calledOnce')
  })
})
