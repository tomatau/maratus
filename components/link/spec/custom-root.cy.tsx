import { getByRole } from '@testing-library/react'
import { Link } from '../src'

describe('Link custom mode', () => {
  it('PRD-002 REQ-011 exposes a link name from content, aria-label, or aria-labelledby', () => {
    cy.mount(
      <nav>
        <Link as="span">Settings</Link>
        <Link
          as="span"
          aria-label="Open profile"
        />
        <span id="help-label">Open help</span>
        <Link
          as="span"
          aria-labelledby="help-label"
        />
      </nav>,
    )

    cy.get('nav').should(($nav) => {
      for (const name of ['Settings', 'Open profile', 'Open help']) {
        expect(
          getByRole($nav[0], 'link', { name }).getAttribute('role'),
        ).to.equal('link')
      }
    })
    cy.injectAxeAtRoot()
    cy.auditA11y()
  })

  it('REQ-012 PRD-041 PRD-042 keeps the default tab stop and allows managed focus', () => {
    cy.mount(
      <>
        <button type="button">Before</button>
        <Link as="span">Default</Link>
        <Link
          as="span"
          tabIndex={-1}
        >
          Managed
        </Link>
        <button type="button">After</button>
      </>,
    )

    cy.contains('button', 'Before').focus()
    cy.realPress('Tab')
    cy.contains('span', 'Default').should('be.focused')
    cy.contains('span', 'Default').should('have.attr', 'tabindex', '0')
    cy.realPress('Tab')
    cy.contains('button', 'After').should('be.focused')
    cy.contains('span', 'Managed').should('have.attr', 'tabindex', '-1')
    cy.contains('span', 'Managed').focus().should('be.focused')
  })

  it('REQ-013 PRD-038 PRD-039 GPRD-009 reaches the click handler through primary click and Enter', () => {
    const calls: string[] = []

    cy.mount(
      <Link
        as="span"
        onClick={() => calls.push('click')}
        onKeyDown={() => calls.push('keydown')}
      >
        Settings
      </Link>,
    )

    cy.getRootElement().realClick()
    cy.getRootElement().should('be.focused')
    cy.realPress('Enter')

    cy.wrap(calls).should('deep.equal', ['click', 'keydown', 'click'])
  })

  it('PRD-039 GPRD-010 dispatches no click on Enter when the consumer prevents default', () => {
    const onElementClick = cy.stub().as('onElementClick')
    const onKeyDown = cy
      .stub()
      .as('onKeyDown')
      .callsFake((event) => event.preventDefault())

    cy.mount(
      <Link
        as="span"
        onKeyDown={onKeyDown}
      >
        Settings
      </Link>,
    )

    cy.getRootElement()
      .then(($root) => $root[0]?.addEventListener('click', onElementClick))
      .focus()
      .realPress('Enter')

    cy.get('@onKeyDown').should('have.been.calledOnce')
    cy.get('@onElementClick').should('not.have.been.called')
  })

  it('PRD-040 forwards middle-click to onAuxClick without dispatching a click', () => {
    const calls: string[] = []

    cy.mount(
      <Link
        as="span"
        onAuxClick={(event) => calls.push(`auxclick ${event.button}`)}
        onClick={() => calls.push('click')}
      >
        Settings
      </Link>,
    )

    cy.getRootElement().realClick({ button: 'middle' })

    cy.wrap(calls).should('deep.equal', ['auxclick 1'])
  })
})

describe('Link custom root attributes', () => {
  it('PRD-008 drops native hyperlink and area props that reach a custom intrinsic root', () => {
    const nativeProps = {
      href: '/settings',
      target: '_blank',
      download: 'settings.json',
      ping: '/log',
      rel: 'noopener',
      hrefLang: 'en-GB',
      type: 'application/json',
      referrerPolicy: 'no-referrer',
      alt: 'Settings',
      shape: 'rect',
      coords: '0,0,10,10',
    }

    cy.mount(
      // @ts-expect-error Simulate props arriving from JavaScript.
      <Link
        as="div"
        id="settings"
        {...nativeProps}
      >
        Settings
      </Link>,
    )

    cy.get('#settings').should(($root) => {
      for (const prop of Object.keys(nativeProps)) {
        expect($root).not.to.have.attr(prop.toLowerCase())
      }
    })
  })
})
