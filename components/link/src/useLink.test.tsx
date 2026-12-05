import type { AreaLinkRootProps, NativeLinkRootProps } from './Link.types'
import { describe, expect, test } from 'bun:test'
import { renderToString } from 'react-dom/server'
import { Link } from './Link'
import { useLink } from './useLink'

describe(useLink, () => {
  test('PRD-006 renders the same native markup as Link', () => {
    const viaComponent = renderToString(<Link href="/settings">Settings</Link>)
    const viaHook = renderToString(<NativeHookLink />)

    expect(viaHook).toBe(viaComponent)
  })

  test('PRD-006 renders the same custom markup as Link', () => {
    const viaComponent = renderToString(<Link as="span">Settings</Link>)
    const viaHook = renderToString(<CustomHookLink />)

    expect(viaHook).toBe(viaComponent)
  })

  test('PRD-006 renders the same area markup as Link', () => {
    const viaComponent = renderToString(
      <Link
        as="area"
        href="/settings"
        alt="Settings"
      />,
    )
    const viaHook = renderToString(<AreaHookLink />)

    expect(viaHook).toBe(viaComponent)
  })

  test('PRD-006 PRD-035 matches Link and forwards native adapter props without href', () => {
    const options = {
      as: RouterAnchor,
      mode: 'native',
      to: '/settings',
      target: '_blank',
      rel: 'noopener',
      'aria-label': 'Open settings',
    } as const

    function AdapterHookLink() {
      const { linkProps } = useLink(options)
      return <RouterAnchor {...linkProps} />
    }

    const viaComponent = renderToString(<Link {...options} />)
    const viaHook = renderToString(<AdapterHookLink />)

    expect(viaHook).toBe(viaComponent)
    expect(viaHook).toContain('href="/settings"')
    expect(viaHook).toContain('target="_blank"')
    expect(viaHook).toContain('rel="noopener"')
    expect(viaHook).toContain('aria-label="Open settings"')
  })

  test('PRD-005 GPRD-004 returns only the named prop bag and omits as and mode from it', () => {
    function PropBags() {
      const intrinsic = useLink({ as: 'a' })
      const adapter = useLink({
        as: RouterAnchor,
        mode: 'native',
        to: '/settings',
      })
      const custom = useLink({
        as: RouterAnchor,
        mode: 'custom',
        to: '/settings',
      })

      const keys = [intrinsic, adapter, custom].map((result) =>
        [
          ...Object.keys(result),
          ...['as', 'mode'].filter((key) => key in result.linkProps),
        ].join(','),
      )
      return <output>{keys.join(' | ')}</output>
    }

    expect(renderToString(<PropBags />)).toBe(
      '<output>linkProps | linkProps | linkProps</output>',
    )
  })

  test('PRD-005 applies intrinsic rules to custom and area roots', () => {
    function IntrinsicRoots() {
      const custom = useLink({ as: 'span' }).linkProps
      const area = useLink({
        as: 'area',
        target: '_blank',
        'aria-label': 'Region',
      }).linkProps

      return (
        <>
          <span {...custom}>Custom</span>
          <area {...area} />
        </>
      )
    }

    const markup = renderToString(<IntrinsicRoots />)
    expect(markup).toContain('role="link"')
    expect(markup).toContain('tabindex="0"')
    expect(markup).toContain('<area/>')
  })

  test('PRD-036 forwards area adapter props and lets the adapter supply href and alt', () => {
    function AreaAdapter(props: AreaLinkRootProps) {
      return (
        <area
          href="/region"
          alt="Fallback"
          {...props}
        />
      )
    }

    function HookArea() {
      const supplied = useLink({
        as: AreaAdapter,
        mode: 'area',
        alt: 'Region',
        target: '_blank',
        'aria-label': 'Open region',
      })
      const defaults = useLink({ as: AreaAdapter, mode: 'area' })

      return (
        <>
          <AreaAdapter {...supplied.linkProps} />
          <AreaAdapter {...defaults.linkProps} />
        </>
      )
    }

    const markup = renderToString(<HookArea />)
    expect(markup).toContain('alt="Region"')
    expect(markup).toContain('target="_blank"')
    expect(markup).toContain('aria-label="Open region"')
    expect(markup).toContain('<area href="/region" alt="Fallback"/>')
  })
})

function RouterAnchor({ to, ...props }: NativeLinkRootProps & { to: string }) {
  return (
    <a
      href={to}
      {...props}
    />
  )
}

function NativeHookLink() {
  const { linkProps } = useLink({ href: '/settings', children: 'Settings' })

  return <a {...linkProps} />
}

function CustomHookLink() {
  const { linkProps } = useLink({ as: 'span', children: 'Settings' })

  return <span {...linkProps} />
}

function AreaHookLink() {
  const { linkProps } = useLink({
    as: 'area',
    href: '/settings',
    alt: 'Settings',
  })

  return <area {...linkProps} />
}
