import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import * as entryPoint from './index'

const { Link } = entryPoint

describe(Link, () => {
  test('PRD-002 treats a React root without a mode as native at runtime', () => {
    function Anchor(props: { href?: string }) {
      return <a {...props}>Settings</a>
    }

    const viaDefault = renderToString(
      // @ts-expect-error Simulate props arriving from JavaScript.
      <Link
        as={Anchor}
        isLoading
      />,
    )

    const viaNative = renderToString(
      <Link
        as={Anchor}
        mode="native"
        isLoading
      />,
    )

    expect(viaDefault).toBe(viaNative)
  })

  test('PRD-007 exports the component and hook from the entry point', () => {
    expect(Object.keys(entryPoint).sort()).toEqual(['Link', 'useLink'])
  })
})
