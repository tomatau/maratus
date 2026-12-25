import type { SeparatorProps } from '../src'
import { Separator } from '../src'

const ROOT_CASES = [
  { props: {}, root: 'native hr' },
  { props: { as: 'div' }, root: 'custom root' },
] satisfies { props: SeparatorProps; root: string }[]

describe('Separator common root props', () => {
  for (const { props, root } of ROOT_CASES) {
    it(`GPRD-005 supports common root props on the ${root}`, () => {
      cy.mount(
        <Separator
          {...props}
          {...createCommonRootProps(COMMON_ROOT_PROPS)}
        />,
      )

      cy.getRootElement().assertSupportsProps(COMMON_ROOT_PROPS)
    })
  }
})
