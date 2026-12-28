import type { LinkProps, ReactRootLinkOptions } from '.'
import type { ComponentClass, ElementType, FC, JSX } from 'react'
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

// PRD-002 PRD-009 a props union checks each root against its own props.
export function CorrelatedRoots({
  options,
  incomplete,
}: {
  options: LinkProps<'a' | typeof RouterAnchor>
  incomplete: LinkProps<'a'> | { as: typeof RouterAnchor; mode: 'native' }
}) {
  return (
    <>
      <Link {...options} />
      {/* @ts-expect-error The React root keeps its required props. */}
      <Link {...incomplete} />
    </>
  )
}

// PRD-002 PRD-009 a root value that could be either kind is rejected.
export function MixedRootValue({ root }: { root: 'a' | typeof RouterAnchor }) {
  // @ts-expect-error Branch on the root and render a Link for each.
  Link({ as: root, mode: 'native', to: '/settings' })

  return root === 'a' ? (
    <Link href="/settings" />
  ) : (
    <Link
      as={root}
      mode="native"
      to="/settings"
    />
  )
}

// PRD-002 PRD-008 PRD-009 narrow an ElementType root before supplying root props.
export function WidenedRoot({ root }: { root: ElementType }) {
  // @ts-expect-error The root could be a custom intrinsic element.
  Link({ as: root, mode: 'native', href: '/settings' })
  // @ts-expect-error The root could be an area.
  Link({ as: root, mode: 'native', isLoading: true })
  // @ts-expect-error The root type does not establish support for arbitrary props.
  Link({ as: root, mode: 'native', foo: 'settings' })

  return root === 'a' ? (
    <Link
      as={root}
      href="/settings"
    />
  ) : null
}

// PRD-002 PRD-009 preserve the correlation in a broadly typed props spread.
export function WidenedRootProps(options: LinkProps<ElementType>) {
  return <Link {...options} />
}

// PRD-007 GPRD-002 consumer wrappers can forward LinkProps.
export function ForwardIntrinsicLink<
  TRoot extends keyof JSX.IntrinsicElements = 'a',
>(props: LinkProps<TRoot> & { as?: TRoot }) {
  return <Link {...props} />
}

export function ForwardLink<TRoot extends ElementType = 'a'>(
  props: LinkProps<TRoot> & { as?: TRoot },
) {
  return <Link {...props} />
}

export function StyledLink<TRoot extends ElementType = 'a'>(
  props: LinkProps<TRoot> & { as?: TRoot },
) {
  return (
    <Link
      {...props}
      className="settings-link"
    />
  )
}

export function RouterLink(
  props: LinkProps<'a'> | LinkProps<typeof RouterAnchor>,
) {
  return <Link {...props} />
}

// @ts-expect-error A wrapper's props union keeps the React root's required props.
RouterLink({ as: RouterAnchor, mode: 'native' })

function EitherRouter(
  _props: { to: string; url?: never } | { to?: never; url: string },
) {
  return null
}

// PRD-002 PRD-009 React roots keep their prop variants.
export function RootPropVariants() {
  // @ts-expect-error A React root keeps its required destination.
  Link({ as: EitherRouter, mode: 'native' })
  // @ts-expect-error A React root keeps its exclusive props.
  Link({ as: EitherRouter, mode: 'native', to: '/settings', url: '/settings' })

  return (
    <>
      <Link
        as={EitherRouter}
        mode="native"
        to="/settings"
      />
      <Link
        as={EitherRouter}
        mode="native"
        url="/settings"
      />
    </>
  )
}

// PRD-002 PRD-009 naming the intrinsic root keeps its checks.
export function NamedIntrinsicRoot() {
  return (
    <>
      <Link
        as="a"
        // @ts-expect-error A link has no disabled behaviour option.
        disabledBehavior="focusable"
        href="/settings"
      />
      <Link
        as="a"
        href="/settings"
        // @ts-expect-error Unknown props are rejected.
        isLoadng
      />
    </>
  )
}

function OtherRouter(_props: { url: string }) {
  return null
}

// PRD-002 PRD-009 options for several React roots keep each root's own props.
export function MixedReactRoots() {
  // @ts-expect-error One root's props reject another's.
  const _mismatched: ReactRootLinkOptions<
    typeof RouterAnchor | typeof OtherRouter
  > = { as: RouterAnchor, mode: 'native', url: '/settings' }
}

// PRD-002 PRD-009 a React root whose props are any cannot be checked.
export function UntypedRoot({
  classRoot,
  root,
}: {
  classRoot: ComponentClass<any>
  root: FC<any>
}) {
  // @ts-expect-error Pass the component's own type.
  Link({ as: root, mode: 'native' })
  // @ts-expect-error Pass the component's own type.
  Link({ as: classRoot, mode: 'native' })
}
