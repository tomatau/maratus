import type { LinkProps } from '.'
import type { ElementType, JSX, Ref } from 'react'
import { forwardRef } from 'react'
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

function OtherRouter(_props: { destination: string }) {
  return null
}

// PRD-002 PRD-009 mixed roots require every possible React root's props and a mode.
export function MixedRootUnion({
  root,
}: {
  root: 'a' | typeof RouterAnchor | typeof OtherRouter
}) {
  return (
    <>
      <Link
        as={root}
        mode="native"
        to="/settings"
        destination="/settings"
      />
      {/* @ts-expect-error Both React roots' required props are needed. */}
      <Link
        as={root}
        mode="native"
      />
      {/* @ts-expect-error The other React root's required prop is needed. */}
      <Link
        as={root}
        mode="native"
        to="/settings"
      />
      {/* @ts-expect-error A possible React root requires a mode. */}
      <Link
        as={root}
        to="/settings"
        destination="/settings"
      />
    </>
  )
}

// PRD-002 PRD-009 correlated root and props unions remain valid.
export function CorrelatedRoots({
  options,
}: {
  options: LinkProps<'a' | typeof RouterAnchor>
}) {
  return <Link {...options} />
}

const intrinsic: LinkProps<'a' | typeof RouterAnchor> = {
  as: 'a',
  href: '/settings',
}
const react: LinkProps<'a' | typeof RouterAnchor> = {
  as: RouterAnchor,
  mode: 'native',
  to: '/settings',
}
void [intrinsic, react]

// PRD-005 PRD-008 mixed roots retain their intrinsic restrictions.
export function MixedIntrinsicRestrictions({
  customRoot,
  areaRoot,
}: {
  customRoot: 'span' | typeof RouterAnchor
  areaRoot: 'area' | typeof RouterAnchor
}) {
  const invalidCustom = {
    as: customRoot,
    mode: 'native' as const,
    to: '/settings',
    href: '/settings',
  }
  // @ts-expect-error A spread with a possible custom root excludes href.
  const invalidSpread = <Link {...invalidCustom} />
  void invalidSpread

  return (
    <>
      <Link
        as={customRoot}
        mode="native"
        to="/settings"
      />
      <Link
        as={areaRoot}
        mode="native"
        to="/settings"
      />
      {/* @ts-expect-error A possible custom root excludes href. */}
      <Link
        as={customRoot}
        mode="native"
        to="/settings"
        href="/settings"
      />
      {/* @ts-expect-error A possible area root excludes loading. */}
      <Link
        as={areaRoot}
        mode="native"
        to="/settings"
        isLoading
      />
      {/* @ts-expect-error A possible area root excludes disabledBehavior. */}
      <Link
        as={areaRoot}
        mode="native"
        to="/settings"
        disabledBehavior="focusable"
      />
      {/* @ts-expect-error A possible area root excludes children. */}
      <Link
        as={areaRoot}
        mode="native"
        to="/settings"
      >
        Settings
      </Link>
      {/* @ts-expect-error A possible area root excludes HTML content. */}
      <Link
        as={areaRoot}
        mode="native"
        to="/settings"
        dangerouslySetInnerHTML={{ __html: 'Settings' }}
      />
    </>
  )
}

// PRD-002 PRD-008 PRD-009 narrow an ElementType root before supplying root props.
export function WidenedRoot({ root }: { root: ElementType }) {
  return (
    <>
      {root === 'a' && (
        <Link
          as={root}
          href="/settings"
        />
      )}
      {/* @ts-expect-error The root could be a custom intrinsic element. */}
      <Link
        as={root}
        mode="native"
        href="/settings"
      />
      {/* @ts-expect-error The root could be an area. */}
      <Link
        as={root}
        mode="native"
        isLoading
      />
      {/* @ts-expect-error The root type does not establish support for arbitrary props. */}
      <Link
        as={root}
        mode="native"
        foo="settings"
      />
      {root !== 'a' && (
        // @ts-expect-error The remaining roots still include adapters with erased props.
        <Link
          as={root}
          mode="native"
          foo="settings"
        />
      )}
    </>
  )
}

// PRD-002 PRD-009 preserve the correlation in a broadly typed props spread.
export function WidenedRootProps(options: LinkProps<ElementType>) {
  return <Link {...options} />
}

// PRD-007 GPRD-002 generic consumer wrappers can forward LinkProps.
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

export function ForwardMixedLink<TRoot extends 'a' | typeof RouterAnchor>(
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

function EitherRouter(
  _props: { to: string; url?: never } | { to?: never; url: string },
) {
  return null
}

// PRD-002 PRD-009 React roots keep their prop variants.
export function RootPropVariants({
  root,
}: {
  root: 'a' | typeof EitherRouter
}) {
  return (
    <>
      <Link
        as={EitherRouter}
        mode="native"
        to="/settings"
      />
      {/* @ts-expect-error A React root keeps its required destination. */}
      <Link
        as={EitherRouter}
        mode="native"
      />
      <Link
        as={root}
        mode="native"
        to="/settings"
      />
      <Link
        as={root}
        mode="native"
        url="/settings"
      />
      {/* @ts-expect-error A possible React root keeps its required destination. */}
      <Link
        as={root}
        mode="native"
      />
      {/* @ts-expect-error A possible React root keeps its exclusive props. */}
      <Link
        as={root}
        mode="native"
        to="/settings"
        url="/settings"
      />
    </>
  )
}

// PRD-002 PRD-005 PRD-009 handlers accept every element a mixed root can render.
export function MixedRootHandlers({
  root,
}: {
  root: 'span' | typeof RouterAnchor
}) {
  return (
    <Link
      as={root}
      mode="native"
      to="/settings"
      onClick={(event) => {
        // @ts-expect-error The event could come from a span.
        void event.currentTarget.href
      }}
    />
  )
}

// PRD-002 PRD-005 PRD-009 refs accept every element a mixed root can render.
export function MixedRootRefs({
  root,
}: {
  root: 'span' | typeof RouterAnchor
}) {
  return (
    <Link
      as={root}
      mode="native"
      to="/settings"
      ref={(element) => {
        // @ts-expect-error The element could be a span.
        void element?.href
      }}
    />
  )
}

const RefRouter = forwardRef<HTMLAnchorElement, { to: string }>(
  function RefRouter() {
    return null
  },
)

// PRD-002 PRD-005 PRD-009 refs accept every element a forwarding mixed root can render.
export function MixedForwardRefRoots({
  root,
}: {
  root: 'span' | typeof RefRouter
}) {
  return (
    <Link
      as={root}
      mode="native"
      to="/settings"
      ref={(element) => {
        // @ts-expect-error The element could be a span.
        void element?.href
      }}
    />
  )
}

function RequiredRefRouter(_props: {
  to: string
  ref: Ref<HTMLAnchorElement>
}) {
  return null
}

// PRD-002 PRD-009 mixed roots keep a React root's required ref.
export function MixedRequiredRefRoots({
  root,
}: {
  root: 'span' | typeof RequiredRefRouter
}) {
  return (
    <>
      <Link
        as={root}
        mode="native"
        to="/settings"
        ref={(element) => {
          // @ts-expect-error The element could be a span.
          void element?.href
        }}
      />
      {/* @ts-expect-error The React root requires a ref. */}
      <Link
        as={root}
        mode="native"
        to="/settings"
      />
    </>
  )
}
