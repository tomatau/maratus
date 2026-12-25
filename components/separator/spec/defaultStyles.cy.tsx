import { Separator } from '../src'

const HOOK_COLOUR = 'rgb(1, 2, 3)'
const HOOK_STYLE = 'dashed'
const HOOK_THICKNESS = '7px'
const TRANSPARENT_COLOUR = /^rgba\(.*, 0\)$/

const ORIENTATIONS = [
  { orientation: 'horizontal', side: 'border-top' },
  { orientation: 'vertical', side: 'border-right' },
] as const

const TOKENS = [
  '--ara-separator-thickness',
  '--ara-separator-style',
  '--ara-separator-detail',
] as const

describe('Separator default styles', () => {
  for (const { orientation, side } of ORIENTATIONS) {
    it(`PRD-001 styles the ${orientation} rule through its tokens`, () => {
      cy.mount(
        <Separator
          data-testid="separator"
          orientation={orientation}
        />,
      )

      cy.getByTestId('separator').assertStyleHook({
        property: `${side}-width`,
        value: HOOK_THICKNESS,
        variable: '--ara-separator-thickness',
      })
      cy.getByTestId('separator').assertStyleHook({
        property: `${side}-style`,
        value: HOOK_STYLE,
        variable: '--ara-separator-style',
      })
      cy.getByTestId('separator').assertStyleHook({
        property: `${side}-color`,
        value: HOOK_COLOUR,
        variable: '--ara-separator-detail',
      })
    })

    for (const token of TOKENS) {
      it(`PRD-001 keeps a solid ${orientation} rule visible when ${token} is initial`, () => {
        cy.mount(
          <Separator
            data-testid="separator"
            orientation={orientation}
            style={{ [token]: 'initial' }}
          />,
        )

        cy.getByTestId('separator').should(($separator) => {
          const style = getComputedStyle($separator[0])

          expect(style.getPropertyValue(`${side}-style`)).to.equal('solid')
          expect(
            parseFloat(style.getPropertyValue(`${side}-width`)),
          ).to.be.greaterThan(0)
          expect(style.getPropertyValue(`${side}-color`)).not.to.match(
            TRANSPARENT_COLOUR,
          )
        })
      })
    }
  }
})
