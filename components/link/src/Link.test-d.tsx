import type { LinkProps } from '.'
import { Link } from '.'

// PRD-002 GPRD-001 GPRD-002 PRD-008 intrinsic roots select their mode and React roots declare it.
export function RootModes() {
  function Anchor({ to }: { to: string }) {
    return <a href={to}>Settings</a>
  }

  // @ts-expect-error Intrinsic roots infer their mode.
  Link({ as: 'span', mode: 'native' })
  // @ts-expect-error A custom intrinsic root excludes native attributes.
  Link({ as: 'span', href: '/settings' })

  return (
    <>
      <Link href="/settings">Settings</Link>
      <Link
        as="a"
        href="/settings"
      >
        Settings
      </Link>
      <Link
        as="area"
        href="/settings"
        alt="Settings"
      />
      <Link
        as="span"
        id="settings"
      >
        Settings
      </Link>
      <Link
        as={Anchor}
        mode="native"
        to="/settings"
      />
      {/* @ts-expect-error React roots require a mode. */}
      <Link
        as={Anchor}
        to="/settings"
      />
      {/* @ts-expect-error React roots keep their required props. */}
      <Link
        as={Anchor}
        mode="native"
      />
    </>
  )
}

function RouterAnchor(_props: { to: string }) {
  return null
}

// PRD-002 PRD-009 Link accepts props that mix intrinsic and React roots.
export function MixedRoots({
  options,
}: {
  options: LinkProps<'a' | typeof RouterAnchor>
}) {
  return <Link {...options} />
}
