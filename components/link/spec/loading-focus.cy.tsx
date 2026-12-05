import { Link } from '../src'

const roots = [{ as: 'a', href: '#settings' }, { as: 'span' }] as const

describe('Link loading focus', () => {
  for (const root of roots) {
    it(`REQ-016 GPRD-011 Tab and Shift+Tab leave a focusable loading ${root.as}`, () => {
      cy.mount(
        <>
          <button type="button">Before</button>
          <Link
            {...root}
            disabledBehavior="focusable"
            isLoading
          >
            Settings
          </Link>
          <button type="button">After</button>
        </>,
      )

      cy.get(root.as).should('have.attr', 'aria-disabled', 'true')
      cy.get(root.as).should('have.attr', 'tabindex', '0')
      cy.contains('button', 'Before').focus()
      cy.realPress('Tab')
      cy.get(root.as).should('be.focused')
      cy.realPress('Tab')
      cy.contains('button', 'After').should('be.focused')
      cy.realPress(['Shift', 'Tab'])
      cy.get(root.as).should('be.focused')
      cy.realPress(['Shift', 'Tab'])
      cy.contains('button', 'Before').should('be.focused')
    })

    it(`PRD-015 keeps a focused ${root.as} focused as loading starts and ends with focusable behaviour`, () => {
      const blur = cy.stub().as('blur')
      const view = (isLoading: boolean) => (
        <Link
          {...root}
          disabledBehavior="focusable"
          isLoading={isLoading}
          tabIndex={-1}
          onBlur={blur}
        >
          Settings
        </Link>
      )

      cy.mount(view(false)).then(({ rerender }) => {
        cy.get(root.as).focus().should('be.focused')
        cy.then(() => rerender(view(true)))
        cy.get(root.as).should('have.attr', 'data-loading')
        cy.get(root.as).should('be.focused').and('have.attr', 'tabindex', '-1')
        cy.then(() => rerender(view(false)))
        cy.get(root.as).should('not.have.attr', 'data-loading')
        cy.get(root.as).should('be.focused').and('have.attr', 'tabindex', '-1')
        cy.get('@blur').should('not.have.been.called')
      })
    })
  }

  it('PRD-014 PRD-015 retains focus as an anchor swaps href for its default loading tab stop', () => {
    const blur = cy.stub().as('blur')
    const view = (isLoading: boolean) => (
      <>
        <button type="button">Before</button>
        <Link
          href="#settings"
          disabledBehavior="focusable"
          isLoading={isLoading}
          onBlur={blur}
        >
          Settings
        </Link>
      </>
    )

    cy.mount(view(false)).then(({ rerender }) => {
      cy.contains('button', 'Before').focus()
      cy.realPress('Tab')
      cy.get('a').should('be.focused')
      cy.get('a').should('have.attr', 'href', '#settings')
      cy.get('a').should('not.have.attr', 'tabindex')

      cy.then(() => rerender(view(true)))
      cy.get('a').should('not.have.attr', 'href')
      cy.get('a').should('be.focused')
      cy.get('a').should('have.attr', 'tabindex', '0')

      cy.then(() => rerender(view(false)))
      cy.get('a').should('have.attr', 'href', '#settings')
      cy.get('a').should('not.have.attr', 'tabindex')
      cy.get('a').should('be.focused')
      cy.get('@blur').should('not.have.been.called')
    })
  })

  it('REQ-010 PRD-013 PRD-014 drops and restores the destination, hyperlink attributes, and authored tab stop in native mode', () => {
    const attributes = {
      href: '#settings',
      target: '_blank',
      download: 'settings.json',
      ping: '/log',
      rel: 'noopener',
      hrefLang: 'en-GB',
      type: 'application/json',
      referrerPolicy: 'no-referrer',
      tabIndex: 0,
    } as const
    const view = (isLoading: boolean) => (
      <>
        <button type="button">Before</button>
        <Link
          {...attributes}
          isLoading={isLoading}
        >
          Settings
        </Link>
        <button type="button">After</button>
      </>
    )

    cy.mount(view(false)).then(({ rerender }) => {
      cy.contains('button', 'Before').focus()
      cy.realPress('Tab')
      cy.get('a').should('be.focused')

      cy.then(() => rerender(view(true)))
      cy.get('a').should(($link) => {
        for (const attribute of Object.keys(attributes)) {
          expect($link).not.to.have.attr(attribute.toLowerCase())
        }
      })
      cy.get('a').should('not.be.focused')
      cy.contains('button', 'Before').focus()
      cy.realPress('Tab')
      cy.contains('button', 'After').should('be.focused')

      cy.contains('button', 'After').blur()
      cy.then(() => rerender(view(false)))
      cy.get('a').should(($link) => {
        for (const [attribute, value] of Object.entries(attributes)) {
          expect($link).to.have.attr(attribute.toLowerCase(), String(value))
        }
      })
      cy.get('a').should('not.be.focused')
    })
  })

  it('PRD-014 PRD-016 REQ-016 retains focus on a custom root when native loading removes its default tab stop', () => {
    const view = (isLoading: boolean) => (
      <>
        <button type="button">Before</button>
        <Link
          as="span"
          isLoading={isLoading}
        >
          Settings
        </Link>
        <button type="button">After</button>
      </>
    )

    cy.mount(view(false)).then(({ rerender }) => {
      cy.contains('button', 'Before').focus()
      cy.realPress('Tab')
      cy.get('span').should('be.focused')

      cy.then(() => rerender(view(true)))
      cy.get('span').should('be.focused').and('have.attr', 'tabindex', '-1')
      cy.realPress('Tab')
      cy.contains('button', 'After').should('be.focused')
      cy.realPress(['Shift', 'Tab'])
      cy.contains('button', 'Before').should('be.focused')

      cy.get('span').focus().should('be.focused')
      cy.realPress(['Shift', 'Tab'])
      cy.contains('button', 'Before').should('be.focused')

      cy.then(() => rerender(view(false)))
      cy.get('span').should('have.attr', 'tabindex', '0')
      cy.realPress('Tab')
      cy.get('span').should('be.focused')
    })
  })

  it('PRD-016 preserves a custom root’s authored tab stop with native loading behaviour', () => {
    cy.mount(
      <>
        <Link
          as="span"
          isLoading
          tabIndex={1}
        >
          Settings
        </Link>
        <button type="button">After</button>
      </>,
    )

    // A positive tabindex comes before every tabindex 0 element.
    cy.contains('button', 'After').focus()
    cy.realPress(['Shift', 'Tab'])
    cy.get('span').should('be.focused').and('have.attr', 'tabindex', '1')
  })

  it('PRD-014 gives an ordinary placeholder no tab stop while loading', () => {
    cy.mount(
      <>
        <button type="button">Before</button>
        <Link
          isLoading
          disabledBehavior="focusable"
        >
          Settings
        </Link>
        <button type="button">After</button>
      </>,
    )

    cy.get('a').should('not.have.attr', 'tabindex')
    cy.contains('button', 'Before').focus()
    cy.realPress('Tab')
    cy.contains('button', 'After').should('be.focused')
  })
})
