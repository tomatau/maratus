import { Link } from '../src'

describe('Link attributes', () => {
  for (const { state, link, attributes } of [
    {
      state: 'a link',
      link: <Link href="#order">Your order</Link>,
      attributes: ['class', 'href'],
    },
    {
      state: 'a loading link',
      link: (
        <Link
          href="#order"
          isLoading
        >
          Your order
        </Link>
      ),
      attributes: ['aria-busy', 'class', 'href'],
    },
    {
      state: 'a placeholder',
      link: <Link hrefLang="en-GB">Your order</Link>,
      attributes: ['class'],
    },
    {
      state: 'a loading placeholder',
      link: (
        <Link
          hrefLang="en-GB"
          isLoading
        >
          Your order
        </Link>
      ),
      attributes: ['aria-busy', 'aria-disabled', 'class', 'role'],
    },
    {
      state: 'a custom root',
      link: <Link as="span">Your order</Link>,
      attributes: ['class', 'role', 'tabindex'],
    },
  ]) {
    it(`GREQ-001 renders only valid HTML attributes on ${state}`, () => {
      cy.mount(link)

      cy.getRootElement().should(($root) => {
        // HTML permits any data attribute.
        const names = $root[0]
          .getAttributeNames()
          .filter((name) => !name.startsWith('data-'))
        expect(names).to.have.members(attributes)
      })
    })
  }
})
