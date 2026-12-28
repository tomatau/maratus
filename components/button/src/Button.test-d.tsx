import type { ButtonProps, ReactRootButtonOptions } from '.'
import type { ComponentClass, ElementType, FC } from 'react'
import { Button } from '.'

// PRD-012 GPRD-001 GPRD-002 intrinsic roots select their mode and React roots declare it.
export function RootModes() {
  function Root({ to }: { to: string }) {
    return <span data-to={to}>Settings</span>
  }

  // @ts-expect-error Intrinsic roots infer their mode.
  Button({ as: 'div', mode: 'custom' })
  // @ts-expect-error A mode without a React root is invalid.
  Button({ mode: 'native' })
  // @ts-expect-error A mode without a React root is invalid.
  Button({ mode: 'custom' })

  return (
    <>
      <Button>Save</Button>
      <Button
        as="button"
        type="submit"
      >
        Save
      </Button>
      <Button as="div">Save</Button>
      <Button
        as={Root}
        mode="custom"
        to="/settings"
      />
      {/* @ts-expect-error React roots require a mode. */}
      <Button
        as={Root}
        to="/settings"
      />
      {/* @ts-expect-error React roots keep their required props. */}
      <Button
        as={Root}
        mode="native"
      />
    </>
  )
}

// PRD-013 PRD-014 only intrinsic custom roots exclude native Button props.
export function NativeNamedProps() {
  function FormRoot(_props: { formAction: number }) {
    return null
  }

  return (
    <>
      <Button
        as={FormRoot}
        mode="custom"
        formAction={42}
      />
      <Button
        as="div"
        // @ts-expect-error Intrinsic custom roots exclude native Button props.
        formAction="/save"
      />
    </>
  )
}

function RouterButton(_props: { to: string }) {
  return null
}

// PRD-012 PRD-014 a props union checks each root against its own props.
export function MixedRoots({
  options,
  incomplete,
}: {
  options: ButtonProps<'button' | typeof RouterButton>
  incomplete:
    | ButtonProps<'button'>
    | { as: typeof RouterButton; mode: 'native' }
}) {
  return (
    <>
      <Button {...options} />
      {/* @ts-expect-error The React root keeps its required props. */}
      <Button {...incomplete} />
    </>
  )
}

function EitherRouter(
  _props: { to: string; url?: never } | { to?: never; url: string },
) {
  return null
}

// PRD-014 React roots keep their prop variants.
export function RootPropVariants() {
  // @ts-expect-error A React root keeps its required destination.
  Button({ as: EitherRouter, mode: 'native' })

  return (
    <Button
      as={EitherRouter}
      mode="native"
      url="/settings"
    />
  )
}

// PRD-012 consumer wrappers can forward ButtonProps.
export function ForwardButton<TRoot extends ElementType = 'button'>(
  props: ButtonProps<TRoot>,
) {
  return <Button {...props} />
}

// PRD-012 Button accepts a choice between custom tags.
export function CustomTags({ root }: { root: 'span' | 'div' }) {
  // @ts-expect-error Props for one tag reject another.
  const _mismatched: ButtonProps<'div'> = { as: 'span' }

  return <Button as={root} />
}

// GPRD-006 PRD-012 naming the intrinsic root keeps its checks.
export function NamedIntrinsicRoot() {
  return (
    <>
      <Button
        as="button"
        // @ts-expect-error Button owns its role.
        role="link"
      />
      <Button
        as="button"
        // @ts-expect-error Unknown props are rejected.
        isLoadng
      />
    </>
  )
}

function OtherRouter(_props: { url: string }) {
  return null
}

// PRD-012 PRD-014 options for several React roots keep each root's own props.
export function MixedReactRoots() {
  // @ts-expect-error One root's props reject another's.
  const _mismatched: ReactRootButtonOptions<
    typeof RouterButton | typeof OtherRouter
  > = { as: RouterButton, mode: 'native', url: '/settings' }
}

// PRD-012 PRD-014 a React root whose props are any cannot be checked.
export function UntypedRoot({
  classRoot,
  root,
}: {
  classRoot: ComponentClass<any>
  root: FC<any>
}) {
  // @ts-expect-error Pass the component's own type.
  Button({ as: root, mode: 'native' })
  // @ts-expect-error Pass the component's own type.
  Button({ as: classRoot, mode: 'native' })
}
