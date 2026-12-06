import type { ButtonProps } from '.'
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

// PRD-012 Button accepts props that mix intrinsic and React roots.
export function MixedRoots({
  options,
}: {
  options: ButtonProps<'button' | typeof RouterButton>
}) {
  return <Button {...options} />
}

// PRD-012 Button accepts a choice between custom tags.
export function CustomTags({ root }: { root: 'span' | 'div' }) {
  // @ts-expect-error Props for one tag reject another.
  const _mismatched: ButtonProps<'div'> = { as: 'span' }

  return <Button as={root} />
}
