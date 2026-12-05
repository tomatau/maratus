import { Link } from '../src'

const hyperlinkProps = {
  download: 'settings.json',
  hrefLang: 'en-GB',
  ping: '/log',
  referrerPolicy: 'no-referrer',
  rel: 'noopener',
  target: '_blank',
  type: 'application/json',
} as const

const namingProps = {
  'aria-label': 'Open settings',
  'aria-labelledby': 'settings-label',
}

describe('Link without a destination', () => {
  for (const [prop, value] of Object.entries(hyperlinkProps)) {
    const attribute = prop.toLowerCase()

    it(`REQ-010 omits supplied ${attribute} on anchors and areas without href`, () => {
      const props = { [prop]: value }

      cy.mount(
        <>
          <Link
            {...props}
            href="/settings"
          >
            Settings link
          </Link>
          <Link {...props}>Settings</Link>
          <Link
            {...props}
            isLoading
          >
            Loading settings
          </Link>
          <map name="settings">
            <Link
              as="area"
              {...props}
            />
            <Link
              as="area"
              href=""
              {...props}
            />
          </map>
        </>,
      )

      cy.get('a, area').should(($roots) => {
        const values = $roots
          .toArray()
          .map((root) => root.getAttribute(attribute))
        expect(values).to.deep.equal([value, null, null, null, null])
      })
    })
  }

  for (const [attribute, value] of Object.entries(namingProps)) {
    it(`REQ-018 omits ${attribute} for generic roots and preserves it for named roles`, () => {
      const props = { [attribute]: value }

      cy.mount(
        <>
          <span id="settings-label">Open settings</span>
          <Link {...props}>Settings</Link>
          <Link
            {...props}
            role="link"
          >
            Settings
          </Link>
          <map name="settings">
            <Link
              as="area"
              {...props}
            />
            <Link
              as="area"
              {...props}
              role="link"
            />
          </map>
        </>,
      )

      cy.get('a, area').should(($roots) => {
        for (const root of [$roots[0], $roots[2]]) {
          expect(root.hasAttribute(attribute), root.outerHTML).to.equal(false)
        }
        for (const root of [$roots[1], $roots[3]]) {
          expect(root.getAttribute(attribute), root.outerHTML).to.equal(value)
        }
      })
    })
  }

  it('PRD-030 leaves placeholders without generated roles, tab stops, or Enter clicks', () => {
    const click = cy.stub().as('click')

    cy.mount(
      <>
        <button type="button">Before</button>
        <Link>Settings</Link>
        <img
          alt="Site map"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          useMap="#settings"
          width={20}
          height={20}
        />
        <map name="settings">
          <Link
            as="area"
            shape="default"
          />
          <Link
            as="area"
            shape="default"
            tabIndex={0}
            onClick={click}
          />
        </map>
        <Link
          tabIndex={0}
          onClick={click}
        >
          Profile
        </Link>
        <button type="button">After</button>
      </>,
    )

    cy.get('a, area').should(($roots) => {
      const roles = $roots.toArray().map((root) => root.getAttribute('role'))
      expect(roles).to.deep.equal([null, null, null, null])
    })
    cy.get('a').first().should('not.have.attr', 'tabindex')
    cy.get('area').first().should('not.have.attr', 'tabindex')
    cy.contains('button', 'Before').focus()
    cy.realPress('Tab')
    cy.get('area').eq(1).should('be.focused')
    cy.realPress('Enter')
    cy.realPress('Tab')
    cy.contains('a', 'Profile').should('be.focused')
    cy.realPress('Enter')
    cy.realPress('Tab')
    cy.contains('button', 'After').should('be.focused')
    cy.get('@click').should('not.have.been.called')

    cy.injectAxeAtRoot()
    cy.auditA11y()
  })
})
