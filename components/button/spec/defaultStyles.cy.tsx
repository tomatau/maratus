import type { ButtonProps } from '../src'
import { Button } from '../src'

const HOOK_COLOUR = 'rgb(1, 2, 3)'
const HOOK_OUTLINE_STYLE = 'dashed'
const FOCUS_OUTLINE_STYLE = 'dotted'
const TRANSPARENT_COLOUR = /^rgba\(.*, 0\)$/

const STATES = ['', '--focus', '--pressed', '--disabled', '--loading'] as const

// Each state carries values of its own, so a precedence assertion cannot pass
// on a coincidence with another state's values.
const STYLE_GROUPS = [
  {
    property: 'background-color',
    component: 'bg',
    theme: 'color-control-bg',
    values: [
      'rgb(70, 70, 70)',
      'rgb(10, 10, 10)',
      'rgb(50, 50, 50)',
      'rgb(54, 54, 54)',
      'rgb(58, 58, 58)',
    ],
  },
  {
    property: 'border-color',
    component: 'detail',
    theme: 'color-control-detail',
    values: [
      'rgb(71, 71, 71)',
      'rgb(20, 20, 20)',
      'rgb(51, 51, 51)',
      'rgb(55, 55, 55)',
      'rgb(59, 59, 59)',
    ],
  },
  {
    property: 'color',
    component: 'fg',
    theme: 'color-control-fg',
    values: [
      'rgb(72, 72, 72)',
      'rgb(30, 30, 30)',
      'rgb(52, 52, 52)',
      'rgb(56, 56, 56)',
      'rgb(60, 60, 60)',
    ],
  },
  {
    property: 'box-shadow',
    component: 'shadow',
    theme: 'shadow-control',
    values: [
      'rgb(73, 73, 73) 0px 0px 0px 1px',
      'rgb(40, 40, 40) 0px 0px 0px 1px',
      'rgb(53, 53, 53) 0px 0px 0px 1px',
      'rgb(57, 57, 57) 0px 0px 0px 1px',
      'rgb(61, 61, 61) 0px 0px 0px 1px',
    ],
  },
] as const

const THEME = `:root {
  ${STYLE_GROUPS.flatMap(({ theme, values }) =>
    STATES.map((state, index) => `--ara-${theme}${state}: ${values[index]};`),
  ).join('\n')}
}`

const STATE_CASES = [
  { props: { kind: 'toggle', pressed: true }, state: '--pressed' },
  {
    props: { disabled: true, disabledBehavior: 'focusable' },
    state: '--disabled',
  },
  {
    props: { disabledBehavior: 'focusable', isLoading: true },
    state: '--loading',
  },
] as const satisfies readonly {
  props: ButtonProps
  state: (typeof STATES)[number]
}[]

const ROOT_CASES = [
  { props: {}, root: 'native button' },
  { props: { as: 'div' }, root: 'custom root' },
] satisfies { props: Partial<ButtonProps>; root: string }[]

function assertStateTokens(
  element: HTMLElement,
  state: (typeof STATES)[number],
) {
  const style = getComputedStyle(element)
  const index = STATES.indexOf(state)

  for (const { property, values } of STYLE_GROUPS) {
    expect(style.getPropertyValue(property), `${property} ${state}`).to.equal(
      values[index],
    )
  }
}

// Each focused root's component tokens must drive its state: set the state's
// own tokens to another state's values, which differ from the theme defaults.
function assertStateHooks(selector: string, state: (typeof STATES)[number]) {
  const index = STATES.indexOf(state)

  for (const { component, property, values } of STYLE_GROUPS) {
    cy.get(selector).assertStyleHook({
      property,
      value: values[(index + 1) % STATES.length],
      variable: `--ara-button-${component}${state}`,
    })
  }
}

function assertRingVisible(element: HTMLElement) {
  const outline = getComputedStyle(element)

  expect(outline.outlineStyle).not.to.equal('none')
  expect(parseFloat(outline.outlineWidth)).to.be.greaterThan(0)
  expect(outline.outlineColor).not.to.match(TRANSPARENT_COLOUR)
}

describe('Button default styles', () => {
  for (const { props, root } of ROOT_CASES) {
    it(`GPRD-005 applies the default and consumer classes to the ${root}`, () => {
      cy.mount(
        <Button
          {...props}
          className="consumer-root"
        >
          Press me
        </Button>,
      )

      cy.getRootElement()
        .should('have.attr', 'class')
        .and('contain', 'button')
        .and('contain', 'consumer-root')
    })

    it(`REQ-021 PRD-004 PRD-027 scopes keyboard focus styles to the focused ${root}`, () => {
      cy.mount(
        <>
          <style>{THEME}</style>
          <button type="button">Before</button>
          <Button
            {...props}
            data-testid="focused"
          >
            Settings
          </Button>
          <Button
            {...props}
            data-testid="unfocused"
          >
            Profile
          </Button>
        </>,
      )

      cy.contains('button', 'Before').realClick()
      cy.get('[data-testid="focused"], [data-testid="unfocused"]').should(
        ($roots) =>
          expect($roots.filter('[data-focus-visible]')).to.have.lengthOf(0),
      )
      cy.realPress('Tab')
      cy.get('[data-testid="focused"]').should(($subject) => {
        const element = $subject[0]

        expect(element.ownerDocument.activeElement).to.equal(element)
        expect(element.getAttribute('data-focus-visible')).to.equal('')
        expect(element.matches(':focus-visible')).to.equal(true)
        assertRingVisible(element)
      })

      // The shared hook marks every root, so the selector needs focus too.
      cy.get('[data-testid="unfocused"]').should(($subject) => {
        const element = $subject[0]

        expect(element.getAttribute('data-focus-visible')).to.equal('')
        expect(element.ownerDocument.activeElement).not.to.equal(element)
        assertStateTokens(element, '')
        expect(getComputedStyle(element).outlineStyle).to.equal('none')
        element.style.setProperty('--ara-button-focus', HOOK_COLOUR)
        element.style.setProperty(
          '--ara-button-focus-style',
          HOOK_OUTLINE_STYLE,
        )
        expect(getComputedStyle(element).outlineStyle).to.equal('none')
        expect(getComputedStyle(element).outlineColor).not.to.equal(HOOK_COLOUR)
      })
    })

    it(`REQ-021 PRD-027 applies the focus, pressed, disabled, and loading tokens to the focused ${root}`, () => {
      const view = (state: ButtonProps) => (
        <>
          <style>{THEME}</style>
          <button type="button">Before</button>
          <Button
            {...({ ...props, ...state } as ButtonProps)}
            data-testid="focused"
          >
            Settings
          </Button>
        </>
      )

      cy.mount(view({})).then(({ rerender }) => {
        cy.contains('button', 'Before').realClick()
        cy.realPress('Tab')
        cy.get('[data-testid="focused"]').should(($subject) => {
          const element = $subject[0]

          expect(element.ownerDocument.activeElement).to.equal(element)
          assertRingVisible(element)
          assertStateTokens(element, '--focus')
        })
        assertStateHooks('[data-testid="focused"]', '--focus')

        for (const { props: stateProps, state } of STATE_CASES) {
          cy.then(() => rerender(view(stateProps)))
          cy.get('[data-testid="focused"]').should(($subject) => {
            const element = $subject[0]

            expect(
              element.ownerDocument.activeElement,
              `${state} focus`,
            ).to.equal(element)
            expect(element.getAttribute('data-focus-visible'), state).to.equal(
              '',
            )
            assertRingVisible(element)
            assertStateTokens(element, state)
          })
          assertStateHooks('[data-testid="focused"]', state)
        }
      })
    })

    it(`GPRD-012 puts loading over disabled and pressed on the ${root}, and keeps their hooks`, () => {
      cy.mount(
        <Button
          {...props}
          disabled
          disabledBehavior="focusable"
          isLoading
          kind="toggle"
          pressed
        >
          Press me
        </Button>,
      )

      cy.getRootElement().should('have.attr', 'data-loading', '')
      cy.getRootElement().should('have.attr', 'aria-disabled', 'true')
      cy.getRootElement().should('have.attr', 'aria-pressed', 'true')
      cy.getRootElement().assertStyleHook({
        property: 'background-color',
        value: HOOK_COLOUR,
        variable: '--ara-button-bg--loading',
      })
    })

    it(`PRD-027 keeps the focus ring on the ${root} from :focus-visible alone, without the state hook`, () => {
      cy.mount(
        <>
          <style>{THEME}</style>
          <button type="button">Before</button>
          <Button
            {...props}
            data-testid="root"
          >
            Settings
          </Button>
        </>,
      )

      cy.contains('button', 'Before').realClick()
      cy.realPress('Tab')
      cy.get('[data-testid="root"]').should('have.attr', 'data-focus-visible')
      cy.get('[data-testid="root"]').then(($subject) =>
        $subject[0].removeAttribute('data-focus-visible'),
      )
      cy.get('[data-testid="root"]').should(($subject) => {
        const element = $subject[0]

        expect(element.matches(':focus-visible')).to.equal(true)
        assertRingVisible(element)
      })
      cy.get('[data-testid="root"]').assertStyleHook({
        property: 'outline-color',
        value: HOOK_COLOUR,
        variable: '--ara-button-focus',
      })
    })

    it(`PRD-027 applies the outline tokens and solid fallback to the ${root} with the state hook`, () => {
      cy.mount(
        <Button
          {...props}
          data-testid="root"
        >
          Settings
        </Button>,
      )

      cy.get('[data-testid="root"]').realClick()
      cy.get('[data-testid="root"]').should(($subject) => {
        const element = $subject[0]
        expect(element.ownerDocument.activeElement).to.equal(element)
        expect(element.matches(':focus-visible')).to.equal(false)
        expect(element).to.not.have.attr('data-focus-visible')

        const style = getComputedStyle(element)
        expect(style.outlineStyle).to.equal('none')
        expect(style.outlineOffset).to.equal('0px')
      })

      cy.get('[data-testid="root"]').then(($subject) =>
        $subject[0].setAttribute('data-focus-visible', ''),
      )
      cy.get('[data-testid="root"]').should(($subject) => {
        const style = getComputedStyle($subject[0])

        expect(style.outlineStyle).to.equal('solid')
        expect(style.outlineColor).to.equal(style.color)
        expect(style.outlineOffset).to.equal('0px')
        expect(parseFloat(style.outlineWidth)).to.be.greaterThan(0)
      })
      cy.get('[data-testid="root"]').assertStyleHook({
        property: 'outline-style',
        value: HOOK_OUTLINE_STYLE,
        variable: '--ara-button-focus-style',
      })
      cy.get('[data-testid="root"]').assertStyleHook({
        property: 'outline-color',
        value: HOOK_COLOUR,
        variable: '--ara-button-focus',
      })
      cy.get('[data-testid="root"]').assertStyleHook({
        property: 'outline-offset',
        value: '5px',
        variable: '--ara-button-focus-offset',
      })
      cy.get('[data-testid="root"]').assertStyleHook({
        property: 'outline-width',
        value: '7px',
        variable: '--ara-button-focus-width',
      })
    })

    it(`PRD-028 maps the focus outline style component token to the control theme token on the ${root}`, () => {
      cy.mount(
        <>
          <style>{`:root { --ara-border-control-focus-style: ${FOCUS_OUTLINE_STYLE}; }`}</style>
          <Button
            {...props}
            data-testid="root"
          >
            Press me
          </Button>
        </>,
      )

      cy.get('[data-testid="root"]').press(Cypress.Keyboard.Keys.TAB)

      cy.get('[data-testid="root"]').should(($subject) => {
        const outline = getComputedStyle($subject[0])

        expect(outline.outlineStyle).to.equal(FOCUS_OUTLINE_STYLE)
        expect(parseFloat(outline.outlineWidth)).to.be.greaterThan(0)
      })
    })

    it(`REQ-007 takes a focusable disabled ${root}'s background from the disabled token`, () => {
      cy.mount(
        <Button
          {...props}
          disabled
          disabledBehavior="focusable"
        >
          Press me
        </Button>,
      )

      cy.getRootElement().assertStyleHook({
        property: 'background-color',
        value: HOOK_COLOUR,
        variable: '--ara-button-bg--disabled',
      })
    })
  }
})
