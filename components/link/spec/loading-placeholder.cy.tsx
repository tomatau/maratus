import type { KeyboardEvent } from 'react'
import { getByRole } from '@testing-library/react'
import { Link } from '../src'

describe('Link loading without a destination', () => {
  it('PRD-034 GREQ-002 reads as a disabled link until href arrives on the same element', () => {
    const view = (href?: string) => (
      <main>
        <button type="button">Before</button>
        <Link
          aria-label="Open your order"
          href={href}
          isLoading={href === undefined}
        >
          Your order
        </Link>
        <button type="button">After</button>
      </main>
    )
    const getLink = ($main: JQuery<HTMLElement>) =>
      getByRole($main[0], 'link', { name: 'Open your order' })
    let placeholder: HTMLElement

    cy.mount(view()).then(({ rerender }) => {
      cy.get('main').should(($main) => {
        placeholder = getLink($main)
        expect(placeholder.getAttribute('aria-disabled')).to.equal('true')
        expect(placeholder.getAttribute('aria-busy')).to.equal('true')
        expect(placeholder.getAttribute('data-loading')).to.equal('')
        expect(placeholder.hasAttribute('href')).to.equal(false)
        expect(placeholder.hasAttribute('tabindex')).to.equal(false)
      })
      cy.contains('button', 'Before').focus()
      cy.realPress('Tab')
      cy.contains('button', 'After').should('be.focused')
      cy.injectAxeAtRoot()
      cy.auditA11y()

      cy.then(() => rerender(view('#order')))
      cy.get('main').should(($main) => {
        const link = getLink($main)
        expect(link).to.equal(placeholder)
        expect(link.getAttribute('href')).to.equal('#order')
        for (const attribute of [
          'aria-busy',
          'aria-disabled',
          'data-loading',
          'role',
        ]) {
          expect(link.hasAttribute(attribute), attribute).to.equal(false)
        }
      })
    })
  })

  for (const { authored, expected } of [
    { authored: ' ', expected: 'link' },
    { authored: 'menuitem', expected: 'menuitem' },
  ]) {
    it(`PRD-034 GPRD-006 exposes ${expected} and owns aria-disabled for the authored role "${authored}"`, () => {
      cy.mount(
        <Link
          aria-disabled={false}
          isLoading
          role={authored}
        >
          Your order
        </Link>,
      )

      cy.get('a').should('have.attr', 'role', expected)
      cy.get('a').should('have.attr', 'aria-disabled', 'true')
    })
  }

  it('GREQ-003 does not activate through pointer or keyboard interaction', () => {
    const handlers = {
      onAuxClick: cy.stub().as('auxClick'),
      onClick: cy.stub().as('click'),
      onMouseDown: cy.stub().as('mouseDown'),
      onPointerDown: cy.stub().as('pointerDown'),
      onTouchStart: cy.stub().as('touchStart'),
    }
    const keys: string[] = []
    const recordKey = (event: KeyboardEvent) => keys.push(event.key)

    cy.mount(
      <Link
        {...handlers}
        isLoading
        onKeyDown={recordKey}
        tabIndex={0}
      >
        Your order
      </Link>,
    )

    cy.get('a').realClick().should('be.focused')
    cy.get('a').realClick({ button: 'middle' })
    cy.get('a').realTouch()
    cy.get('a').focus().realPress('Enter')
    // Another key still reaches the handler, so the silence is suppression.
    cy.realPress('Escape')
    cy.wrap(keys).should('deep.equal', ['Escape'])
    for (const name of [
      'auxClick',
      'click',
      'mouseDown',
      'pointerDown',
      'touchStart',
    ]) {
      cy.get(`@${name}`).should('not.have.been.called')
    }
  })
})
