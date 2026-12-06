import type { KeyboardEvent } from 'react'

export type ActivationHandlers = {
  onClick?: unknown
  onKeyDown?: (event: KeyboardEvent<never>) => void
  onKeyUp?: (event: KeyboardEvent<never>) => void
  onMouseDown?: unknown
  onPointerDown?: unknown
  onTouchStart?: unknown
}

const ACTIVATION_KEYS = new Set(['Enter', ' '])

// Lets a component suppress consumer activation, for example while it is
// loading or disabled. Pointer handlers are dropped, and key handlers skip
// Enter and Space, so other keys can still move focus.
export function suppressActivation<TProps extends ActivationHandlers>(
  props: TProps,
  isSuppressed: boolean,
): TProps {
  return isSuppressed ? suppressActivationForKeys(props) : props
}

// Supplied keys are cancelled even without a consumer handler; omitted keys need one.
export function suppressActivationForKeys<TProps extends ActivationHandlers>(
  props: TProps,
  keys?: ReadonlySet<string>,
): TProps {
  const {
    onClick: _onClick,
    onKeyDown,
    onKeyUp,
    onMouseDown: _onMouseDown,
    onPointerDown: _onPointerDown,
    onTouchStart: _onTouchStart,
    ...otherProps
  } = props

  return {
    ...otherProps,
    ...(onKeyDown || keys
      ? { onKeyDown: skipActivationKeys(onKeyDown, keys) }
      : {}),
    ...(onKeyUp || keys ? { onKeyUp: skipActivationKeys(onKeyUp, keys) } : {}),
  } as TProps
}

function skipActivationKeys<TEvent extends KeyboardEvent<never>>(
  handler: ((event: TEvent) => void) | undefined,
  keys: ReadonlySet<string> = ACTIVATION_KEYS,
): (event: TEvent) => void {
  return (event) => {
    if (keys.has(event.key)) {
      event.preventDefault()
      return
    }

    handler?.(event)
  }
}
