import type { MouseEvent } from 'react'
import { Link } from '../src'

const HOOK_COLOUR = 'rgb(1, 2, 3)'
const TRANSPARENT_COLOUR = /^rgba\(.*, 0\)$/

const STATES = ['', '--hover', '--focus', '--loading'] as const

const STYLE_GROUPS = [
  {
    property: 'color',
    component: 'fg',
    theme: 'color-nav-fg',
    values: [
      'rgb(10, 20, 30)',
      'rgb(20, 30, 40)',
      'rgb(30, 40, 50)',
      'rgb(40, 50, 60)',
    ],
  },
  {
    property: 'text-decoration-color',
    component: 'decoration-detail',
    theme: 'color-nav-detail',
    values: [
      'rgb(60, 50, 40)',
      'rgb(50, 40, 30)',
      'rgb(40, 30, 20)',
      'rgb(30, 20, 10)',
    ],
  },
  {
    property: 'text-decoration-line',
    component: 'decoration-line',
    theme: 'decoration-nav-line',
    values: ['underline', 'overline', 'underline overline', 'line-through'],
  },
  {
    property: 'text-decoration-style',
    component: 'decoration-style',
    theme: 'decoration-nav-style',
    values: ['solid', 'dotted', 'double', 'dashed'],
  },
  {
    property: 'text-decoration-thickness',
    component: 'decoration-thickness',
    theme: 'decoration-nav-thickness',
    values: ['1px', '2px', '3px', '4px'],
  },
] as const

const THEME = `:root {
  --ara-border-nav-focus-style: dotted;
  ${STYLE_GROUPS.flatMap(({ theme, values }) =>
    STATES.map((state, index) => `--ara-${theme}${state}: ${values[index]};`),
  ).join('\n')}
}`

function assertStateTokens(state: (typeof STATES)[number]) {
  const index = STATES.indexOf(state)

  cy.getByTestId('link').should(($link) => {
    const style = getComputedStyle($link[0])
    for (const { property, values } of STYLE_GROUPS) {
      expect(style.getPropertyValue(property), property).to.equal(values[index])
    }
  })
  for (const { component, property, values } of STYLE_GROUPS) {
    cy.getByTestId('link').assertStyleHook({
      property,
      value: values[(index + 1) % STATES.length],
      variable: `--ara-link-${component}${state}`,
    })
  }
}

describe('Link default styles', () => {
  it('PRD-047 reverts a loading root to its native underline when the loading line token is initial', () => {
    cy.mount(
      <>
        <style>
          {':root { --ara-link-decoration-line--loading: initial; }'}
        </style>
        <Link
          as="u"
          data-testid="link"
          isLoading
        >
          Settings
        </Link>
      </>,
    )

    cy.getByTestId('link').should(
      'have.css',
      'text-decoration-line',
      'underline',
    )
  })

  it('PRD-047 preserves the native anchor underline when decoration tokens are initial', () => {
    const decoration = STYLE_GROUPS.filter(({ property }) =>
      property.startsWith('text-decoration-'),
    )
    const unsetDecoration = decoration.flatMap(({ theme }) =>
      STATES.map((state) => `--ara-${theme}${state}: initial;`),
    )
    const style = { color: HOOK_COLOUR }

    cy.mount(
      <>
        <style>{`:root { ${unsetDecoration.join(' ')} }`}</style>
        <button type="button">Before</button>
        <Link
          data-testid="link"
          href="#settings"
          style={style}
        >
          Settings
        </Link>
        <a
          data-testid="native"
          href="#profile"
          style={style}
        >
          Profile
        </a>
      </>,
    )

    cy.contains('button', 'Before').realClick()
    cy.getByTestId('native').then(($native) => {
      const nativeStyle = getComputedStyle($native[0])
      cy.getByTestId('link').should(($link) => {
        const linkStyle = getComputedStyle($link[0])
        expect(linkStyle.textDecorationLine).to.equal('underline')
        for (const { property } of decoration) {
          expect(linkStyle.getPropertyValue(property), property).to.equal(
            nativeStyle.getPropertyValue(property),
          )
        }
      })
    })
    cy.getByTestId('link').realHover()
    cy.getByTestId('link').should(
      'have.css',
      'text-decoration-line',
      'underline',
    )

    cy.contains('button', 'Before').realClick()
    cy.realPress('Tab')
    cy.getByTestId('link').should('be.focused')
    cy.getByTestId('link').should(
      'have.css',
      'text-decoration-line',
      'underline',
    )
  })

  for (const props of [{ href: '#settings' }, { as: 'span' }] as const) {
    const root = 'as' in props ? 'custom link' : 'anchor'

    it(`REQ-008 PRD-003 PRD-043 scopes keyboard focus styles to the focused ${root}`, () => {
      const view = (isLoading: boolean) => (
        <>
          <button type="button">Before</button>
          <Link
            {...props}
            data-testid="focused"
            disabledBehavior="focusable"
            isLoading={isLoading}
          >
            Settings
          </Link>
          <Link
            {...props}
            data-testid="unfocused"
          >
            Profile
          </Link>
        </>
      )

      const assertVisibleFocus = ($link: JQuery<HTMLElement>) => {
        const element = $link[0]
        expect(element.ownerDocument.activeElement).to.equal(element)
        expect(element.getAttribute('data-focus-visible')).to.equal('')
        expect(element.matches(':focus-visible')).to.equal(true)
        const outline = getComputedStyle(element)

        expect(outline.outlineStyle).not.to.equal('none')
        expect(parseFloat(outline.outlineWidth)).to.be.greaterThan(0)
        expect(outline.outlineColor).not.to.match(TRANSPARENT_COLOUR)
      }

      cy.mount(view(false)).then(({ rerender }) => {
        cy.contains('button', 'Before').realClick()
        cy.get('[data-testid="focused"], [data-testid="unfocused"]').should(
          ($links) =>
            expect($links.filter('[data-focus-visible]')).to.have.lengthOf(0),
        )
        cy.realPress('Tab')
        cy.get('[data-testid="focused"]').should(assertVisibleFocus)
        cy.get('[data-testid="focused"]').assertStyleHook({
          property: 'outline-color',
          value: HOOK_COLOUR,
          variable: '--ara-link-focus',
        })
        cy.get('[data-testid="unfocused"]').should(($link) => {
          expect($link).to.have.attr('data-focus-visible', '')
          $link[0].style.setProperty('--ara-link-focus', HOOK_COLOUR)
          expect(getComputedStyle($link[0]).outlineColor).not.to.equal(
            HOOK_COLOUR,
          )
        })

        cy.then(() => rerender(view(true)))
        cy.get('[data-testid="focused"]').should(assertVisibleFocus)
        cy.get('[data-testid="focused"]').assertStyleHook({
          property: 'color',
          value: HOOK_COLOUR,
          variable: '--ara-link-fg--loading',
        })
      })
    })

    it(`PRD-043 applies the outline tokens and solid fallback to the pointer-focused ${root} with the state hook`, () => {
      cy.mount(
        <Link
          {...props}
          data-testid="link"
          tabIndex={0}
          onClick={(event: MouseEvent) => event.preventDefault()}
        >
          Settings
        </Link>,
      )

      cy.get('[data-testid="link"]').realClick()
      cy.get('[data-testid="link"]')
        .should(($link) => {
          expect($link[0].ownerDocument.activeElement).to.equal($link[0])
          expect($link[0].matches(':focus-visible')).to.equal(false)
          expect($link).not.to.have.attr('data-focus-visible')
        })
        .then(($link) => {
          $link[0].setAttribute('data-focus-visible', '')
        })
      cy.get('[data-testid="link"]').should(($link) => {
        const style = getComputedStyle($link[0])

        expect(style.outlineStyle).to.equal('solid')
        expect(style.outlineColor).to.equal(style.color)
        expect(style.outlineOffset).to.equal('0px')
        expect(parseFloat(style.outlineWidth)).to.be.greaterThan(0)
      })
      cy.get('[data-testid="link"]').assertStyleHook({
        property: 'outline-style',
        value: 'dashed',
        variable: '--ara-link-focus-style',
      })
      cy.get('[data-testid="link"]').assertStyleHook({
        property: 'outline-color',
        value: HOOK_COLOUR,
        variable: '--ara-link-focus',
      })
      cy.get('[data-testid="link"]').assertStyleHook({
        property: 'outline-offset',
        value: '5px',
        variable: '--ara-link-focus-offset',
      })
      cy.get('[data-testid="link"]').assertStyleHook({
        property: 'outline-width',
        value: '7px',
        variable: '--ara-link-focus-width',
      })
    })

    it(`REQ-020 PRD-044 PRD-045 PRD-046 applies all base, hover, focus, and loading tokens on the ${root}`, () => {
      const view = (isLoading: boolean) => (
        <>
          <style>{THEME}</style>
          <button type="button">Before</button>
          <Link
            {...props}
            data-testid="link"
            disabledBehavior="focusable"
            isLoading={isLoading}
          >
            Settings
          </Link>
        </>
      )

      cy.mount(view(false)).then(({ rerender }) => {
        cy.contains('button', 'Before').realClick()
        assertStateTokens('')

        cy.getByTestId('link').realHover()
        assertStateTokens('--hover')

        cy.contains('button', 'Before').realClick()
        cy.realPress('Tab')
        cy.getByTestId('link').should('be.focused')
        cy.getByTestId('link').should('have.css', 'outline-style', 'dotted')
        assertStateTokens('--focus')

        cy.then(() => rerender(view(true)))
        cy.getByTestId('link').should('have.attr', 'data-loading', '')
        assertStateTokens('--loading')
      })
    })
  }
})
