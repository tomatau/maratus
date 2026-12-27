import { getByRole } from '@testing-library/react'
import { Link } from '../src'

const roots = [
  { props: { as: 'a', href: '#settings' }, tabIndex: null },
  { props: { as: 'span' }, tabIndex: '0' },
] as const

describe('Link loading', () => {
  for (const { props, tabIndex } of roots) {
    const tag = props.as

    it(`REQ-016 REQ-017 PRD-004 PRD-021 GPRD-008 exposes loading and leaves activation, focus, and the disabled state unchanged on ${tag}`, () => {
      const click = cy.stub().as('click')
      const blur = cy.stub().as('blur')
      const view = (isLoading: boolean) => (
        <>
          <button type="button">Before</button>
          <Link
            {...props}
            isLoading={isLoading}
            onBlur={blur}
            onClick={click}
          >
            Settings
          </Link>
          <button type="button">After</button>
        </>
      )
      let calls = 0
      const assertState = (isLoading: boolean) => {
        cy.get(tag)
          .parent()
          .should(($container) => {
            const link = getByRole($container[0], 'link', {
              name: 'Settings',
              busy: isLoading,
            })
            expect(link.getAttribute('data-loading')).to.equal(
              isLoading ? '' : null,
            )
            expect(link.getAttribute('aria-busy')).to.equal(
              isLoading ? 'true' : null,
            )
            expect(link.getAttribute('aria-disabled')).to.equal(null)
            expect(link.getAttribute('tabindex')).to.equal(tabIndex)
          })
        cy.get(tag).realClick().should('be.focused')
        cy.realPress('Enter')
        calls += 2
        cy.get('@click').should('have.callCount', calls)
      }

      cy.mount(view(false)).then(({ rerender }) => {
        assertState(false)
        cy.then(() => rerender(view(true)))
        assertState(true)
        cy.injectAxeAtRoot()
        cy.auditA11y()
        cy.then(() => rerender(view(false)))
        assertState(false)
        cy.get('@blur').should('not.have.been.called')

        cy.then(() => rerender(view(true)))
        cy.get(tag).should('have.attr', 'data-loading', '')
        cy.realPress('Tab')
        cy.contains('button', 'After').should('be.focused')
        cy.realPress(['Shift', 'Tab'])
        cy.get(tag).should('be.focused')
        cy.realPress(['Shift', 'Tab'])
        cy.contains('button', 'Before').should('be.focused')
      })
    })

    for (const supplied of [false, true]) {
      it(`PRD-022 PRD-026 keeps an authored ${supplied} aria-busy and aria-disabled while idle and loading on ${tag}`, () => {
        const view = (isLoading: boolean) => (
          <Link
            {...props}
            aria-busy={supplied}
            aria-disabled={supplied}
            isLoading={isLoading}
          >
            Settings
          </Link>
        )
        const assertAuthored = () => {
          cy.get(tag).should('have.attr', 'aria-busy', String(supplied))
          cy.get(tag).should('have.attr', 'aria-disabled', String(supplied))
        }

        cy.mount(view(false)).then(({ rerender }) => {
          assertAuthored()
          cy.then(() => rerender(view(true)))
          cy.get(tag).should('have.attr', 'data-loading', '')
          assertAuthored()
        })
      })
    }
  }

  it('PRD-013 keeps the destination and hyperlink attributes while loading', () => {
    const attributes = {
      href: '#settings',
      target: '_blank',
      download: 'settings.json',
      ping: '/log',
      rel: 'noopener',
      hrefLang: 'en-GB',
      type: 'application/json',
      referrerPolicy: 'no-referrer',
    } as const

    cy.mount(
      <Link
        {...attributes}
        isLoading
      >
        Settings
      </Link>,
    )

    cy.get('a').should(($link) => {
      expect($link).to.have.attr('data-loading', '')
      for (const [attribute, value] of Object.entries(attributes)) {
        expect($link).to.have.attr(attribute.toLowerCase(), value)
      }
    })
  })

  it('PRD-027 GPRD-008 keeps an authored role and destination on a loading tab', () => {
    const view = (isLoading: boolean) => (
      <div role="tablist">
        <Link
          aria-selected={false}
          href="#settings"
          isLoading={isLoading}
          role="tab"
        >
          Settings
        </Link>
      </div>
    )

    cy.mount(view(false)).then(({ rerender }) => {
      for (const isLoading of [false, true]) {
        cy.then(() => rerender(view(isLoading)))
        cy.get('[role="tablist"]').should(($tablist) => {
          const tab = getByRole($tablist[0], 'tab', { name: 'Settings' })
          expect(tab.hasAttribute('data-loading')).to.equal(isLoading)
          expect(tab.getAttribute('href')).to.equal('#settings')
          expect(tab.hasAttribute('aria-disabled')).to.equal(false)
        })
      }
    })
  })

  it('PRD-025 GPRD-006 keeps the link role on a custom root while idle and loading', () => {
    // The types forbid role, so a consumer can only reach it untyped.
    const authoredRole = { role: 'button' }
    const view = (isLoading: boolean) => (
      <Link
        as="span"
        {...authoredRole}
        isLoading={isLoading}
      >
        Settings
      </Link>
    )

    cy.mount(view(false)).then(({ rerender }) => {
      cy.get('span').should('have.attr', 'role', 'link')
      cy.then(() => rerender(view(true)))
      cy.get('span').should('have.attr', 'data-loading', '')
      cy.get('span').should('have.attr', 'role', 'link')
    })
  })
})
