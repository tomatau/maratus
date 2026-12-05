import { getByRole } from '@testing-library/react'
import { Link } from '../src'

describe('Link native mode', () => {
  describe('accessibility', () => {
    it('REQ-002 REQ-004 links named by text content, aria-label, and aria-labelledby have no automatic axe violations', () => {
      cy.mount(
        <nav>
          <Link href="/settings">Settings</Link>
          <Link
            aria-label="Open profile"
            href="/profile"
          />
          <span id="help-label">Open help</span>
          <Link
            aria-labelledby="help-label"
            href="/help"
          />
        </nav>,
      )

      cy.get('nav').should(($nav) => {
        for (const name of ['Settings', 'Open profile', 'Open help']) {
          expect(getByRole($nav[0], 'link', { name }).tagName).to.equal('A')
        }
      })
      cy.injectAxeAtRoot()
      cy.auditA11y()
    })
  })

  describe('native states and semantics', () => {
    it('REQ-001 PRD-001 renders a native anchor with href when navigable', () => {
      cy.mount(<Link href="/settings">Settings</Link>)

      cy.getRootElement()
        .should('match', 'a')
        .and('have.attr', 'href', '/settings')
        .and('have.text', 'Settings')
    })

    it('PRD-001 renders a native anchor without href when none is supplied', () => {
      cy.mount(<Link>Settings</Link>)

      cy.getRootElement().should('match', 'a').and('not.have.attr', 'href')
    })

    it('REQ-002 REQ-004 native link with href keeps its text content and implicit role', () => {
      cy.mount(<Link href="/settings">Settings</Link>)

      cy.get('a')
        .should('have.attr', 'href', '/settings')
        .and('have.text', 'Settings')
        .and('not.have.attr', 'role')
    })

    it('REQ-002 REQ-004 native link with href forwards aria-label', () => {
      cy.mount(
        <Link
          aria-label="Open settings"
          href="/settings"
        >
          Settings
        </Link>,
      )

      cy.get('a')
        .should('have.attr', 'href', '/settings')
        .and('have.attr', 'aria-label', 'Open settings')
    })

    it('REQ-002 REQ-004 native link with href references its aria-labelledby element', () => {
      cy.mount(
        <>
          <span
            data-testid="label"
            id="link-label"
          >
            Open settings
          </span>
          <Link
            aria-labelledby="link-label"
            href="/settings"
          >
            Settings
          </Link>
        </>,
      )

      cy.get('a')
        .should('have.attr', 'href', '/settings')
        .assertReferences('aria-labelledby', ['label'])
    })

    it('REQ-006 native link does not set a redundant explicit link role', () => {
      cy.mount(<Link href="/settings">Settings</Link>)

      cy.get('a')
        .should('have.attr', 'href', '/settings')
        .and('not.have.attr', 'role')
    })

    it('PRD-010 native anchor preserves hyperlink attributes', () => {
      cy.mount(
        <Link
          download="settings.json"
          href="/settings"
          hrefLang="en-GB"
          ping="/log"
          referrerPolicy="no-referrer"
          rel="noopener noreferrer"
          target="_blank"
          type="application/json"
        >
          Settings
        </Link>,
      )

      cy.get('a')
        .should('have.attr', 'href', '/settings')
        .and('have.attr', 'target', '_blank')
        .and('have.attr', 'rel', 'noopener noreferrer')
        .and('have.attr', 'download', 'settings.json')
        .and('have.attr', 'hreflang', 'en-GB')
        .and('have.attr', 'ping', '/log')
        .and('have.attr', 'referrerpolicy', 'no-referrer')
        .and('have.attr', 'type', 'application/json')
    })
  })

  describe('focus visibility', () => {
    it('PRD-003 sets the focus-visible state hook on keyboard focus but not after pointer input', () => {
      cy.mount(
        <>
          <button type="button">Before</button>
          <Link href="/settings">Settings</Link>
        </>,
      )

      cy.contains('button', 'Before').realClick()
      cy.get('a').should('not.have.attr', 'data-focus-visible')

      cy.realPress('Tab')
      cy.get('a')
        .should('be.focused')
        .and('have.attr', 'data-focus-visible', '')
    })
  })
})
