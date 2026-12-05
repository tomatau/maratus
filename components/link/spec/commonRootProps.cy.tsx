import type { LinkProps } from '../src'
import { Link } from '../src'

// Differs from the custom root's fallback of 0, so a dropped tabIndex shows.
const CUSTOM_ROOT_PROPS = { ...COMMON_ROOT_PROPS, tabIndex: -1 }

const ROOT_CASES = [
  { commonProps: COMMON_ROOT_PROPS, props: {}, root: 'native anchor' },
  { commonProps: CUSTOM_ROOT_PROPS, props: { as: 'div' }, root: 'custom root' },
] satisfies {
  commonProps: Cypress.CommonRootProps
  props: LinkProps
  root: string
}[]

describe('Link common root props', () => {
  for (const { commonProps, props, root } of ROOT_CASES) {
    it(`GPRD-005 supports common root props on the ${root}`, () => {
      cy.mount(
        <Link
          {...props}
          {...createCommonRootProps(commonProps)}
        >
          Settings
        </Link>,
      )

      cy.getRootElement().assertSupportsProps(commonProps)
      cy.getRootElement().should('have.attr', 'class').and('contain', 'link')
    })
  }

  it('GPRD-005 forwards common props to an area', () => {
    cy.mount(
      <map name="settings">
        <Link
          as="area"
          href="#settings"
          alt="Settings"
          {...createCommonRootProps(COMMON_ROOT_PROPS)}
        />
      </map>,
    )

    cy.get('map > area').assertSupportsProps(COMMON_ROOT_PROPS)
  })

  it('PRD-037 preserves aria-current tokens on supported roots', () => {
    cy.mount(
      <>
        <Link
          href="/settings"
          aria-current="page"
        >
          Settings
        </Link>
        <Link
          as="span"
          aria-current="step"
        >
          Confirm
        </Link>
        <map name="settings">
          <Link
            as="area"
            href="/profile"
            alt="Profile"
            aria-current="location"
          />
        </map>
        <Link href="/help">Help</Link>
      </>,
    )

    cy.get('a, span, area').should(($roots) => {
      expect(
        $roots.toArray().map((root) => root.getAttribute('aria-current')),
      ).to.deep.equal(['page', 'step', 'location', null])
    })
  })
})
