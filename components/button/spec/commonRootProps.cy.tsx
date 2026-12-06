import type { ButtonProps } from '../src'
import { Button } from '../src'

// Differs from the custom root's fallback of 0, so a dropped tabIndex shows.
const CUSTOM_ROOT_PROPS = { ...COMMON_ROOT_PROPS, tabIndex: -1 }

const ROOT_CASES = [
  { commonProps: COMMON_ROOT_PROPS, props: {}, root: 'native button' },
  { commonProps: CUSTOM_ROOT_PROPS, props: { as: 'div' }, root: 'custom root' },
] satisfies {
  commonProps: Cypress.CommonRootProps
  props: ButtonProps
  root: string
}[]

describe('Button common root props', () => {
  for (const { commonProps, props, root } of ROOT_CASES) {
    it(`GPRD-005 supports common root props on the ${root}`, () => {
      cy.mount(
        <Button
          {...props}
          {...createCommonRootProps(commonProps)}
        >
          Press me
        </Button>,
      )

      cy.getRootElement().assertSupportsProps(commonProps)
    })
  }
})
