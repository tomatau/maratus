import { getByRole } from '@testing-library/react'
import { Link } from '../src'

const roots = [{ as: 'a', href: '#settings' }, { as: 'span' }] as const

describe('Link loading ARIA', () => {
  it('PRD-034 only generates disabled ARIA for a loading placeholder with a non-blank role', () => {
    const click = cy.stub().as('placeholderClick')

    cy.mount(
      <>
        <Link
          isLoading
          onClick={click}
          tabIndex={0}
        >
          No authored state
        </Link>
        <Link
          aria-disabled={false}
          isLoading
          role=" "
        >
          Authored false
        </Link>
        <Link
          aria-disabled
          isLoading
        >
          Authored true
        </Link>
        <Link
          aria-disabled={false}
          isLoading
          role="link"
        >
          Authored role
        </Link>
      </>,
    )

    cy.get('a').should(($anchors) => {
      expect(
        $anchors
          .toArray()
          .map((anchor) => anchor.getAttribute('aria-disabled')),
      ).to.deep.equal([null, 'false', 'true', 'true'])
    })
    cy.contains('a', 'No authored state').should(($placeholder) => {
      expect($placeholder).not.to.have.attr('role')
      expect($placeholder).to.have.attr('data-loading', '')
      expect($placeholder).to.have.attr('aria-busy', 'true')
      expect($placeholder).to.have.attr('tabindex', '0')
    })
    cy.contains('a', 'No authored state').realClick()
    cy.get('@placeholderClick').should('not.have.been.called')
  })

  for (const root of roots) {
    const semantics =
      root.as === 'a' ? 'REQ-017 PRD-023 PRD-028 PRD-029' : 'PRD-024'

    it(`PRD-004 PRD-021 ${semantics} exposes loading semantics and restores idle semantics on ${root.as}`, () => {
      const view = (isLoading: boolean) => (
        <Link
          {...root}
          aria-label="Open settings"
          isLoading={isLoading}
        >
          Settings
        </Link>
      )

      cy.mount(view(false)).then(({ rerender }) => {
        cy.get(root.as)
          .parent()
          .should(($container) => {
            const link = getByRole($container[0], 'link', {
              name: 'Open settings',
              busy: false,
            })
            expect(link.hasAttribute('data-loading')).to.equal(false)
            expect(link.hasAttribute('aria-busy')).to.equal(false)
            expect(link.hasAttribute('aria-disabled')).to.equal(false)
          })

        cy.then(() => rerender(view(true)))
        cy.get(root.as)
          .parent()
          .should(($container) => {
            const link = getByRole($container[0], 'link', {
              name: 'Open settings',
              busy: true,
            })
            expect(link.getAttribute('data-loading')).to.equal('')
            expect(link.getAttribute('aria-disabled')).to.equal('true')
          })
        cy.injectAxeAtRoot()
        cy.auditA11y()

        cy.then(() => rerender(view(false)))
        cy.get(root.as)
          .parent()
          .should(($container) => {
            const link = getByRole($container[0], 'link', {
              name: 'Open settings',
              busy: false,
            })
            expect(link.hasAttribute('data-loading')).to.equal(false)
            expect(link.hasAttribute('aria-busy')).to.equal(false)
            expect(link.hasAttribute('aria-disabled')).to.equal(false)
            if (root.as === 'a') {
              expect(link.getAttribute('href')).to.equal('#settings')
              expect(link.hasAttribute('role')).to.equal(false)
            }
          })
      })
    })

    it(`PRD-022 GPRD-006 GPRD-008 keeps authored busy state and protects loading semantics on ${root.as}`, () => {
      const consumerClick = cy.stub().as('consumerClick')
      const cancelled: boolean[] = []
      const overrides = { role: 'heading', 'aria-disabled': false }
      const view = (isLoading: boolean) => (
        <div onClick={(event) => cancelled.push(event.defaultPrevented)}>
          <Link
            {...root}
            {...(isLoading || root.as === 'span' ? overrides : {})}
            aria-busy={false}
            isLoading={isLoading}
            onClick={consumerClick}
          >
            Settings
          </Link>
        </div>
      )

      cy.mount(view(false)).then(({ rerender }) => {
        cy.get(root.as).should('have.attr', 'aria-busy', 'false')
        cy.then(() => rerender(view(true)))
        cy.get(root.as)
          .parent()
          .should(($container) => {
            const link = getByRole($container[0], 'link', {
              name: 'Settings',
              busy: false,
            })
            expect(link.getAttribute('aria-busy')).to.equal('false')
            expect(link.getAttribute('aria-disabled')).to.equal('true')
          })
        cy.get(root.as).realClick()
        cy.wrap(cancelled).should('deep.equal', [true])
        cy.get('@consumerClick').should('not.have.been.called')
      })
    })
  }

  it('PRD-023 PRD-026 PRD-027 preserves an anchor tab role and restores authored disabled ARIA after loading', () => {
    const view = (isLoading: boolean, ariaDisabled: boolean) => (
      <div role="tablist">
        <Link
          aria-disabled={ariaDisabled}
          aria-selected={false}
          href="#settings"
          isLoading={isLoading}
          role="tab"
        >
          Settings
        </Link>
      </div>
    )

    cy.mount(view(false, true)).then(({ rerender }) => {
      cy.get('[role="tablist"]').should(($tablist) => {
        const tab = getByRole($tablist[0], 'tab', { name: 'Settings' })
        expect(tab.getAttribute('href')).to.equal('#settings')
        expect(tab.getAttribute('aria-disabled')).to.equal('true')
      })
      cy.then(() => rerender(view(true, false)))
      cy.get('[role="tablist"]').should(($tablist) => {
        const tab = getByRole($tablist[0], 'tab', { name: 'Settings' })
        expect(tab.hasAttribute('href')).to.equal(false)
        expect(tab.getAttribute('aria-disabled')).to.equal('true')
      })
      cy.then(() => rerender(view(false, false)))
      cy.get('[role="tablist"]').should(($tablist) => {
        const tab = getByRole($tablist[0], 'tab', { name: 'Settings' })
        expect(tab.getAttribute('href')).to.equal('#settings')
        expect(tab.getAttribute('aria-disabled')).to.equal('false')
      })
    })
  })

  it('PRD-027 preserves an authored anchor role list with surrounding whitespace while loading', () => {
    const role = ' \t doc-noteref\t link  '

    cy.mount(
      <Link
        href="#note"
        isLoading
        role={role}
      >
        Note
      </Link>,
    )

    cy.get('a').should('have.attr', 'role', role)
  })

  it('PRD-025 PRD-026 protects the idle custom role and preserves idle disabled ARIA on supported roots', () => {
    const customProps = { role: 'button', 'aria-disabled': true }

    cy.mount(
      <div>
        <Link aria-disabled>Unavailable destination</Link>
        <Link
          as="span"
          {...customProps}
        >
          Settings
        </Link>
      </div>,
    )

    cy.get('a').should('have.attr', 'aria-disabled', 'true')
    cy.getRootElement().should(($container) => {
      const link = getByRole($container[0], 'link', { name: 'Settings' })
      expect(link.getAttribute('aria-disabled')).to.equal('true')
    })
  })
})
