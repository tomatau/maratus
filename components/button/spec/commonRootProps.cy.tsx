import type { ButtonProps } from '../src'
import { Button } from '../src'

const ROOT_CASES = [
  { props: {}, root: 'native button' },
  { props: { as: 'div' }, root: 'custom root' },
] satisfies { props: Partial<ButtonProps>; root: string }[]

const commonRootProps = {
  className: 'common-root-class',
  data: {
    name: 'data-common-root-prop',
    value: 'supported',
  },
  dir: 'rtl' as const,
  eventHandlers: [
    {
      alias: 'commonRootFocus',
      prop: 'onFocus',
    },
    {
      alias: 'commonRootBlur',
      prop: 'onBlur',
    },
    {
      alias: 'commonRootClick',
      prop: 'onClick',
    },
    {
      alias: 'commonRootClickCapture',
      prop: 'onClickCapture',
    },
    {
      alias: 'commonRootKeyDown',
      prop: 'onKeyDown',
    },
    {
      alias: 'commonRootPointerDown',
      prop: 'onPointerDown',
    },
    {
      alias: 'commonRootMouseEnter',
      prop: 'onMouseEnter',
    },
    {
      alias: 'commonRootTouchStart',
      prop: 'onTouchStart',
    },
  ],
  id: 'common-root-id',
  lang: 'en-GB',
  ref: {
    alias: 'commonRootRef',
  },
  style: {
    name: '--common-root-prop',
    value: 'supported',
  },
  tabIndex: 0,
  title: 'Common root title',
} satisfies Cypress.CommonRootProps

describe('Button common root props', () => {
  for (const { props, root } of ROOT_CASES) {
    it(`GPRD-005 supports common root props on the ${root}`, () => {
      cy.mount(
        <Button
          {...props}
          {...createCommonRootProps(commonRootProps)}
        >
          Press me
        </Button>,
      )

      cy.getRootElement().assertSupportsProps(commonRootProps)
    })
  }
})
