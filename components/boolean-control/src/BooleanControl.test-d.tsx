import { BooleanControl } from './index'

// PRD-028 the disabled option sets the disabled state on both roots.
export function AriaDisabledRoots() {
  return (
    <>
      {/* @ts-expect-error The native checkbox takes no aria-disabled. */}
      <BooleanControl aria-disabled>{() => null}</BooleanControl>
      {/* @ts-expect-error The custom root takes no aria-disabled. */}
      <BooleanControl
        aria-disabled
        checked={false}
        mode="custom"
        role="checkbox"
      >
        {() => null}
      </BooleanControl>
    </>
  )
}
